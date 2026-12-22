package mg.brieville.btaconnect

import android.annotation.SuppressLint
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/**
 * Audio d'appel : PCM 16 kHz mono 16 bits, paquets de 40 ms envoyés en Payload.fromBytes (pas de flux : évite l'erreur 8012).
 * Repris d'OFFLINE CONNECT V11. Le premier octet de chaque paquet est MAGIC.
 */
class OcAudio {
    companion object {
        const val RATE = 16000
        const val FRAME = 640
        const val FRAMES_PER_PACKET = 2
        const val MAGIC: Byte = 0x7F
        private const val MAX_QUEUE = 3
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
        val minBuf = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val rec = AudioRecord(
            MediaRecorder.AudioSource.VOICE_COMMUNICATION, RATE,
            AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT,
            maxOf(minBuf, FRAME * 4)
        )
        if (rec.state != AudioRecord.STATE_INITIALIZED) {
            rec.release()
            active = false
            throw IllegalStateException("micro_indisponible")
        }
        recorder = rec
        rec.startRecording()
        Thread({
            val size = FRAME * FRAMES_PER_PACKET
            val buf = ByteArray(size)
            try {
                while (active) {
                    var n = 0
                    while (n < size && active) {
                        val r = rec.read(buf, n, size - n)
                        if (r <= 0) return@Thread
                        n += r
                    }
                    if (!active) break
                    if (muted) buf.fill(0)
                    val pkt = ByteArray(size + 1)
                    pkt[0] = MAGIC
                    System.arraycopy(buf, 0, pkt, 1, size)
                    send(pkt)
                }
            } catch (e: Exception) {
            }
        }, "oc-audio-send").start()

        val outMin = AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
        val t = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setSampleRate(RATE)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build()
            )
            .setBufferSizeInBytes(maxOf(outMin, FRAME * 2))
            .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
            .setTransferMode(AudioTrack.MODE_STREAM)
            .build()
        track = t
        queue.clear()
        t.play()
        Thread({
            try {
                while (active) {
                    val pkt = queue.poll(200, TimeUnit.MILLISECONDS) ?: continue
                    t.write(pkt, 1, pkt.size - 1)
                }
            } catch (e: Exception) {
            }
        }, "oc-audio-play").start()
    }

    fun enqueue(pkt: ByteArray) {
        if (!active || pkt.size <= 1) return
        if (queue.size >= MAX_QUEUE) queue.clear()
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
