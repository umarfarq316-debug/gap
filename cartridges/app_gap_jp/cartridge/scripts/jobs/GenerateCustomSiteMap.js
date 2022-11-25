var Site = require("dw/system/Site");
var Status = require("dw/system/Status");
var System = require("dw/system/System");
var FileWriter = require("dw/io/FileWriter");
var XMLStreamWriter = require("dw/io/XMLStreamWriter");
var File = require("dw/io/File");
var ContentMgr = require("dw/content/ContentMgr");
var ProductMgr = require("dw/catalog/ProductMgr");
var URLUtils = require("dw/web/URLUtils");
var CatalogMgr = require("dw/catalog/CatalogMgr");

var sitePreferences = require("~/cartridge/scripts/helpers/preference");
var sitemapHelpers = require("~/cartridge/scripts/helpers/sitemapHelpers");
var JSONHelper = require("~/cartridge/scripts/helpers/json");

var xmlFirstRaw = "<urlset xmlns='http://www.sitemaps.org/schemas/sitemap/0.9' xmlns:image='http://www.google.com/schemas/sitemap-image/1.1' xmlns:xhtml='http://www.w3.org/1999/xhtml' xmlns:xsi='http://www.w3.org/2001/XMLSchema-instance' xsi:schemaLocation='http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd http://www.google.com/schemas/sitemap-image/1.1 http://www.google.com/schemas/sitemap-image/1.1/sitemap-image.xsd http://www.w3.org/1999/xhtml http://www.w3.org/2002/08/xhtml/xhtml1-strict.xsd'>";

var xsw;
var type;
var customPriority;
var customChangefreq;
var urlCount = 0;
var fileNameIndex = 0;
var hostName;
var brands;

/**
 * The main function
 * @param {Object} args Job parameters
 * @returns {dw.system.Status} The status for the job step
 */
function customSiteMap(args) {
    try {
        brands = args.Brands ? args.Brands.trim().toLowerCase().split(",") : null;

        if (empty(brands)) {
            return new Status(Status.ERROR, "ERROR", "Brands are missing!");
        }

        var customChangeFrequencies = sitePreferences.getValue("customChangeFrequencies");
        customChangeFrequencies = JSONHelper.parse(customChangeFrequencies);

        var customPriorities = sitePreferences.getValue("customPriorities");
        customPriorities = JSONHelper.parse(customPriorities);

        type = args.Type ? args.Type.trim().toLowerCase() : null;
        customPriority = customPriorities && customPriorities[type] ? customPriorities[type] : "";
        customChangefreq = customChangeFrequencies && customChangeFrequencies[type] ? customChangeFrequencies[type] : "";

        // Checking/Creating "/sitemaps" folder in IMPEX.
        sitemapHelpers.createSitemapFolder();

        brands.forEach(function (brand) {
            fileNameIndex = 0;
            brand = brand.trim();
            hostName = (brand && brand + "HostName" in Site.current.preferences.custom) ? Site.current.preferences.custom[brand + "HostName"] : "";

            // Generates Category site map objects in XML.
            generateSiteMap(brand);
        });

        return new Status(Status.OK, "OK", "GenerateCustomSiteMap successfully executed.");
    } catch (e) {
        return new Status(Status.ERROR, "ERROR", e.message + "(at line number " + e.lineNumber + ")");
    }
}

/**
 * Generates sitemap files in IMPEX
 * @param {String} brand
 */
function generateSiteMap(brand) {
    var outputFile = new File(sitemapHelpers.getFileName(brand, type, fileNameIndex));
    var fileWriter = new FileWriter(outputFile);
    xsw = new XMLStreamWriter(fileWriter);

    xsw.writeStartDocument();
    xsw.writeRaw(xmlFirstRaw);

    switch (type) {
        case "category":
            var siteCatalog = CatalogMgr.getSiteCatalog();
            var rootCatalog = siteCatalog.getRoot();

            handleCategories(rootCatalog, fileWriter, brand);
            break;
        case "content":
            var siteLibraryRootFolder = ContentMgr.getSiteLibrary().getRoot();
            handleContents(siteLibraryRootFolder, fileWriter, brand);
            break;
        case "pipeline":
            handlePipelines(fileWriter, brand);
            break;
        case "product":
            handleProducts(fileWriter, brand);
            break;
        case "folder":
            var siteFolders = ContentMgr.getSiteLibrary().getRoot();
            handleFolders(siteFolders, fileWriter, brand);
            break;
        default:
            break;
    }

    xsw.writeRaw("</urlset>");

    xsw.writeEndDocument();
    xsw.close();
    fileWriter.close();
}

/**
 * Handles the product sitemap URLs.
 * @param {dw.io.FileWriter} fileWriter
 * @param {String} brand
 */
function handleProducts(fileWriter, brand) {
    var productsIterator = ProductMgr.queryAllSiteProducts();
    while (productsIterator.hasNext()) {
        var product = productsIterator.next();

        // if (!product.isMaster() && product.online && product.siteMapIncluded) {
        if (!product.isMaster() && product.online && product.brand === brand) {

            processObject(product, fileWriter, brand);
        }
    }
}

/**
 * Handles the pipeline URLs in sitemap files.
 * @param {dw.io.FileWriter} fileWriter
 * @param {String} brand
 */
function handlePipelines(fileWriter, brand) {
    var pipelines = sitePreferences.getValue("customSitemapPipelines");
    pipelines = JSONHelper.parse(pipelines);

    var pipelinePreferences = System.getPreferences();

    if (pipelines) {
        for (var i = 0; i < pipelines.length; i++) {
            var pipeline = pipelines[i];
            var pipelineObject = {
                ID: pipeline,
                lastModified: pipelinePreferences.lastModified
            };

            processObject(pipelineObject, fileWriter, brand);
        }
    }
}

/**
 * Handles the folders sitemap URLs.
 * @param {dw.content.Folder} siteFolders
 * @param {dw.io.FileWriter} fileWriter
 * @param {String} brand
 */
function handleFolders(siteFolders, fileWriter, brand) {
    var onlineSubFolders = siteFolders.getOnlineSubFolders().toArray();

    for (var f = 0; f < onlineSubFolders.length; f++) {
        var folder = onlineSubFolders[f];

        handleFolders(folder, fileWriter, brand);
        processObject(folder, fileWriter, brand);
    }
}

/**
 * Handles the contents as recursive.
 * @param {dw.content.Folder} rootFolder
 * @param {dw.io.FileWriter} fileWriter
 * @param {String} brand
 */
function handleContents(rootFolder, fileWriter, brand) {
    var subFolders = rootFolder.getOnlineSubFolders().toArray();
    var folderContent = rootFolder.getOnlineContent().toArray();

    for (var i = 0; i < folderContent.length; i++) {
        var content = folderContent[i];

        // if (!empty(content) && !empty(content.online) && content.siteMapIncluded) {
        if (!empty(content) && !empty(content.online)) {
            // Do not use the other brands' content assets
            var isContentAvailableForBrand = brands.every(function (brandID) {
                return brand === brandID || content.ID.indexOf("-" + brandID) === -1;
            });

            if (isContentAvailableForBrand) {
                processObject(content, fileWriter, brand);
            }
        }
    }

    for (var j = 0; j < subFolders.length; j++) {
        var folder = subFolders[j];

        handleContents(folder, fileWriter, brand);
    }
}

/**
 * Handles the categories as recursive.
 * @param {dw.catalog.Category} category Current category
 * @param {dw.io.FileWriter} fileWriter
 * @param {String} brand
 */
function handleCategories(category, fileWriter, brand) {
    var subCategories = category.getOnlineSubCategories().toArray();

    for (let i = 0; i < subCategories.length; i++) {
        var subCategory = subCategories[i];

        if (subCategory.online && (category.ID !== "root" || subCategory.ID === brand)) {
            handleCategories(subCategory, fileWriter, brand);
            processObject(subCategory, fileWriter, brand);
        }
    }
}

/**
 * Sets XML objects in XML files.
 * @param {Object} object Current sitemap object
 * @param {dw.io.FileWriter} fileWriter
 * @param {String} brand
 */
function processObject(object, fileWriter, brand) {
    var lastMod = "";
    var loc = "";

    // Checking sitemap included attribute for sub categories.
    // if (type === "category" && !object.siteMapIncluded) {
    //     return;
    // }

    // Checking sitemap included attribute and online status for folders.
    // if (type === "folder" && (!object.siteMapIncluded || !object.online)) {
    if (type === "folder" && !object.online) {
        return;
    }

    switch (type) {
        case "category":
            loc = URLUtils.https("Search-Show", "cgid", object.ID).host(hostName).toString();
            lastMod = sitemapHelpers.getLastModifiedDate(object);
            break;
        case "content":
            loc = URLUtils.https("Page-Show", "cid", object.ID).host(hostName).toString();
            lastMod = sitemapHelpers.getLastModifiedDate(object);
            break;
        case "pipeline":
            loc = URLUtils.https(object.ID).host(hostName).toString();
            lastMod = sitemapHelpers.getLastModifiedDate(object);
            break;
        case "product":
            loc = URLUtils.https("Product-Show", "pid", object.ID).host(hostName).toString();
            lastMod = sitemapHelpers.getLastModifiedDate(object);
            break;
        case "folder":
            loc = URLUtils.https("Search-ShowContent", "fdid", object.ID).host(hostName).toString();
            lastMod = sitemapHelpers.getLastModifiedDate(object);
            break;
        default:
            break;
    }

    xsw.writeStartElement("url");
    xsw.writeAttribute("id", object.ID);

    xsw.writeStartElement("loc");
    xsw.writeCharacters(loc);
    xsw.writeEndElement();

    xsw.writeStartElement("lastmod");
    xsw.writeCharacters(lastMod);
    xsw.writeEndElement();

    xsw.writeStartElement("changefreq");
    xsw.writeCharacters(customChangefreq);
    xsw.writeEndElement();

    xsw.writeStartElement("priority");
    xsw.writeCharacters(customPriority);
    xsw.writeEndElement();

    xsw.writeEndElement();

    urlCount++;

    var objectSizeLimit = sitePreferences.getValue("linksPerSitemapFile");
    // Size limitation check and splitting the locale files without issues.
    if (urlCount == objectSizeLimit) {
        xsw.writeRaw("</urlset>");
        xsw.writeEndDocument();
        xsw.close();
        fileWriter.close();

        var file = new File(sitemapHelpers.getFileName(brand, type, fileNameIndex));
        fileWriter = new FileWriter(file);
        xsw = new XMLStreamWriter(fileWriter);

        xsw.writeStartDocument();
        xsw.writeRaw(xmlFirstRaw);

        urlCount = 0;
        fileNameIndex++;
    }
}

exports.customSiteMap = customSiteMap;
