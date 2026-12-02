const { app, BrowserWindow, session, shell, Menu } = require("electron");
const path = require("path");
function create() {
  const w = new BrowserWindow({
    width: 1100, height: 780, minWidth: 400, minHeight: 600,
    title: "Brieville Tech Academy", backgroundColor: "#0b2a4d",
    icon: path.join(__dirname, "app", "icon-512.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  Menu.setApplicationMenu(null);
  w.loadFile(path.join(__dirname, "app", "index.html"));
  w.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
}
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) =>
    cb(["media", "notifications", "clipboard-sanitized-write", "fullscreen"].includes(perm)));
  create();
  app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) create(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
