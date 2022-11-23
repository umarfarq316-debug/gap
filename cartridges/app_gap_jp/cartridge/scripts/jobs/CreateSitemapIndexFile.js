var Site = require("dw/system/Site");
var Status = require("dw/system/Status");
var File = require("dw/io/File");
var SitemapMgr = require("dw/sitemap/SitemapMgr");

var fileNamePrefix = "customSitemap_";

/**
 * The main function
 * @returns {dw.system.Status} The status for the job step
 */
function run(args) {
    try {
        var brands = args.Brands ? args.Brands.trim().toLowerCase().split(",") : null;

        var siteID = Site.getCurrent().getID();
        var sitemapFolder = new File(
            [File.IMPEX, "src", "sitemaps"].join(File.SEPARATOR)
        );

        if (sitemapFolder.exists() && sitemapFolder.isDirectory()) {
            var sitemapFiles = sitemapFolder.listFiles();

            brands.forEach(function (brand) {
                var hostName = (brand && brand + "HostName" in Site.current.preferences.custom) ? Site.current.preferences.custom[brand + "HostName"] : "";
                deleteCurrentSitemapFiles(hostName);

                for (var file of sitemapFiles.toArray()) {
                    var fileName = fileNamePrefix + siteID + "_" + brand;

                    if (file && file.getFullPath().indexOf(".xml") > -1 && file.getName().indexOf(fileName) > -1) {
                        SitemapMgr.addCustomSitemapFile(hostName, file);
                    }
                }
            });
        }

        return new Status(Status.OK, "OK", "CreateSiteMapIndexFile successfully executed.");
    } catch (e) {
        return new Status(Status.ERROR, "ERROR", e.message + "(at line number " + e.lineNumber + ")");
    }
}

/**
 * Deletes sitemap index files
 * @param {String} hostName
 */
function deleteCurrentSitemapFiles(hostName) {
    var currentSitemapFiles = SitemapMgr.getCustomSitemapFiles().get(hostName);

    if (empty(currentSitemapFiles)) {
        return;
    }

    for (var file of currentSitemapFiles.toArray()) {
        if (file.fileName.indexOf(fileNamePrefix) > -1) {
            SitemapMgr.deleteCustomSitemapFile(file);
        }
    }
}

exports.Run = run;
