var Status = require("dw/system/Status");

function archiveSitemapFiles() {
    var sitemapHelpers = require("~/cartridge/scripts/helpers/sitemapHelpers");

    try {
        // Checking/Creating "/sitemaps/archive" folder in IMPEX.
        sitemapHelpers.archiveSitemapFiles();

        return new Status(Status.OK, "OK", "archiveSitemapFiles successfully executed.");
    } catch (e) {
        return new Status(Status.ERROR, "ERROR", e.message + "(at line number " + e.lineNumber + ")");
    }
}

exports.ArchiveSitemapFiles = archiveSitemapFiles;
