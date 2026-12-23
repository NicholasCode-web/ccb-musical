/// <reference path="../pb_data/types.d.ts" />
// Remove the old Hostinger preview URL from databases restored from Horizons.
migrate((app) => {
    const settings = app.settings()
    if (String(settings.meta.appURL || "").includes("app-preview.com") || String(settings.meta.appURL || "").includes("/hcgi/platform")) {
        settings.meta.appURL = "http://localhost/pb"
    }
    if (!settings.meta.appName || String(settings.meta.appName).includes("app-preview.com")) {
        settings.meta.appName = "CCB Musical"
    }
    settings.meta.hideControls = false
    app.save(settings)
})
