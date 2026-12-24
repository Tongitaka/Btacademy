package mg.brieville.btaconnect

import android.annotation.SuppressLint
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/**
 * Audio d'appel, version « faible débit » : capture 16 kHz, réduite à 8 kHz et compressée en G.711 µ-law (8 bits).
 * Débit : 8 ko/s (64 kbit/s) au lieu de 32 ko/s : la liaison Bluetooth ne s'engorge plus, donc plus de retard qui s'accumule.
 * Paquets de 40 ms envoyés en Payload.fromBytes. Premier octet de chaque paquet : MAGIC.
 */
class OcAudio {
    companion object {
        const val CAP_RATE = 16000
        const val PLAY_RATE = 8000
        const val CAP_SAMPLES = 640          // 40 ms à 16 kHz
        const val OUT_SAMPLES = CAP_SAMPLES / 2   // 320 échantillons à 8 kHz = 320 octets µ-law
        const val MAGIC: Byte = 0x7F
        private const val MAX_QUEUE = 3

        private const val BIAS = 0x84
        private const val CLIP = 8159
        private val SEG_END = intArrayOf(0x3F, 0x7F, 0xFF, 0x1FF, 0x3FF, 0x7FF, 0xFFF, 0x1FFF)

        fun toUlaw(sample: Int): Byte {
            var pcm = sample shr 2
            val mask: Int
            if (pcm < 0) {
                pcm = -pcm
                mask = 0x7F
            } else {
                mask = 0xFF
            }
            if (pcm > CLIP) pcm = CLIP
            pcm += BIAS shr 2
            var seg = 0
            while (seg < 8 && pcm > SEG_END[seg]) seg++
            if (seg >= 8) return (0x7F xor mask).toByte()
            val u = (seg shl 4) or ((pcm shr (seg + 1)) and 0x0F)
            return (u xor mask).toByte()
        }

        fun fromUlaw(b: Byte): Short {
            val u = b.toInt().inv() and 0xFF
            var t = ((u and 0x0F) shl 3) + BIAS
            t = t shl ((u and 0x70) shr 4)
            return (if ((u and 0x80) != 0) BIAS - t else t - BIAS).toShort()
        }
    }

    @Volatile
    var muted = false

    @Volatile
    private var active = false
    private var recorder: AudioRecord? = null
    private var track: AudioTrack? = null
    private val queue = LinkedBlockingQueue<ByteArray>()

    @SuppressLint("MissingPermission")
    @Synchronized
    fun start(send: (ByteArray) -> Unit) {
        stop()
        active = true
        val minBuf = AudioRecord.getMinBufferSize(CAP_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val rec = AudioRecord(
            MediaRecorder.AudioSource.VOICE_COMMUNICATION, CAP_RATE,
            AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT,
            maxOf(minBuf, CAP_SAMPLES * 4)
        )
        if (rec.state != AudioRecord.STATE_INITIALIZED) {
            rec.release()
            active = false
            throw IllegalStateException("micro_indisponible")
        }
        recorder = rec
        rec.startRecording()
        Thread({
            val bytes = ByteArray(CAP_SAMPLES * 2)
            try {
                while (active) {
                    var n = 0
                    while (n < bytes.size && active) {
                        val r = rec.read(bytes, n, bytes.size - n)
                        if (r <= 0) return@Thread
                        n += r
                    }
                    if (!active) break
                    val sh = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
                    val pkt = ByteArray(OUT_SAMPLES + 1)
                    pkt[0] = MAGIC
                    for (i in 0 until OUT_SAMPLES) {
                        val s = if (muted) 0 else (sh.get(2 * i).toInt() + sh.get(2 * i + 1).toInt()) / 2
                        pkt[i + 1] = toUlaw(s)
                    }
                    send(pkt)
                }
            } catch (e: Exception) {
            }
        }, "oc-audio-send").start()

        val outMin = AudioTrack.getMinBufferSize(PLAY_RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val t = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setSampleRate(PLAY_RATE)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build()
            )
            .setBufferSizeInBytes(maxOf(outMin, OUT_SAMPLES * 4))
            .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
            .setTransferMode(AudioTrack.MODE_STREAM)
            .build()
        track = t
        queue.clear()
        t.play()
        Thread({
            val pcm = ShortArray(OUT_SAMPLES)
            try {
                while (active) {
                    val pkt = queue.poll(200, TimeUnit.MILLISECONDS) ?: continue
                    val n = minOf(pkt.size - 1, pcm.size)
                    for (i in 0 until n) pcm[i] = fromUlaw(pkt[i + 1])
                    t.write(pcm, 0, n)
                }
            } catch (e: Exception) {
            }
        }, "oc-audio-play").start()
    }

    fun enqueue(pkt: ByteArray) {
        if (!active || pkt.size <= 1) return
        // Garde le retard bas : si on prend du retard, on jette les plus anciens paquets.
        while (queue.size >= MAX_QUEUE) queue.poll()
        queue.offer(pkt)
    }

    @Synchronized
    fun stop() {
        active = false
        muted = false
        try {
            recorder?.stop()
        } catch (e: Exception) {
        }
        try {
            recorder?.release()
        } catch (e: Exception) {
        }
        try {
            track?.stop()
        } catch (e: Exception) {
        }
        try {
            track?.release()
        } catch (e: Exception) {
        }
        recorder = null
        track = null
        queue.clear()
    }
}
