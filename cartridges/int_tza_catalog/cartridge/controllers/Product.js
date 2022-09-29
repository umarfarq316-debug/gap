/**
* Add Altezza attributes to viewData for product page requests
*
* @module  controllers/product
*/
"use strict";

var server = require("server");
server.extend(module.superModule);

var URLUtils = require("dw/web/URLUtils");

function makeCanonical(target) {
    var canonical = null;
    if (target) {
        if (target.indexOf("https://") == 0 || target.indexOf("http://") == 0) {
            canonical = target;
        } else {
            //if canonical is not an absolute url, treat it as a product id
            canonical = URLUtils.https("Product-Show", "pid", target).toString();
        }
    }

    return canonical;
}

function replaceImagePlaceholders(text, product) {
    if (!text) return text;

    var placeholderPattern = /\[\[image::product::(.*?)\]\]/g ;

    var defaultImage;
    try {
        // get first available product image - small, medium, large
        var image;
        if (!image) image = product.getImage("small");
        if (!image) image = product.getImage("medium");
        if (!image) image = product.getImage("large");

        if (image) defaultImage = image.getHttpsURL().toString();

    } finally {
        if (!defaultImage) defaultImage = "imageNotFound.jpg";
    }

    return text.replace(placeholderPattern, function (match, thisImage) {
        if (thisImage) {
            if (thisImage.indexOf("/images/") != -1 && defaultImage.indexOf("/images/") != -1) {
                var imageName = thisImage.substring(thisImage.indexOf("/images"));
                var imageUrl = defaultImage.substring(0, defaultImage.indexOf("/images/"));
                return imageUrl + imageName;
            }

        }
        return defaultImage;
    });
}

function replaceLinkPlaceholders(text) {
    if (!text) return text;

    var placeholderPattern = /\[\[link::(category|product)::(.*?)\]\]/g ;

    return text.replace(placeholderPattern, function (match, objtype, objid) {
        if (objtype == "category" && objid) {
            return URLUtils.https("Search-Show", "cgid", objid).toString();
        } else if (objtype == "product" && objid) {
            return URLUtils.https("Product-Show", "pid", objid).toString();
        }

        //unknown type - clear placeholder
        return "";
    });
}

function replaceBreadcrumbPlaceholders(text, product) {
    if (!text) return text;

    var placeholderPattern = /"?\[\[breadcrumb\]\]"?/g ;

    return text.replace(placeholderPattern, function () {
        var breadcrumb = {};
        var itemList = [];
        if (product) {
            itemList.push({name: product.name, url: URLUtils.https("Product-Show", "pid", product.ID).toString()});
            var category = product.variant ? product.masterProduct.primaryCategory : product.primaryCategory;
            while (category && category.ID !== "root") {
                itemList.push({ name: category.displayName, url: URLUtils.https("Search-Show", "cgid", category.ID).toString()});
                category = category.parent;
            }
        }

        if (itemList.length > 1) {
            breadcrumb["@context"] = "https://schema.org/";
            breadcrumb["@type"] = "BreadcrumbList" ;
            breadcrumb["itemListElement"] = [];

            var position = 1;
            for (var i = itemList.length - 1; i >= 0; i--) {
                var item = { "@type": "ListItem", "position":position++, "item":{"@id":itemList[i].url, "name":itemList[i].name}};
                breadcrumb["itemListElement"].push(item);
            }
        }

        return JSON.stringify(breadcrumb);
    });
}

function replacePricePlaceholders(text, product) {
    if (!text) return text;

    var placeholderPattern = /"?\[\[current_price\]\]"?/g ;

    return text.replace(placeholderPattern, function () {
        var price = "";

        if (product.price.sales) price = product.price.sales.decimalPrice;
        else if (product.price.list) price = product.price.list.decimalPrice;

        return price;
    });
}

server.append("Show", function (req, res, next) {
    var viewData = res.getViewData();
    var tzaAttributes = {};
    try {
        var product = viewData.product.raw;
        var custom = product.custom;

        tzaAttributes.canonicalUrl = makeCanonical(custom.tza_canonical);
        tzaAttributes.h1 = custom.tza_h1;
        tzaAttributes.metaTitle = custom.tza_metatitle;
        tzaAttributes.metaDescription = custom.tza_metadescription;
        tzaAttributes.noIndex = custom.tza_noindex;
        tzaAttributes.openGraph = replaceImagePlaceholders(custom.tza_opengraph, product);

        var schemaOrg = replaceImagePlaceholders(custom.tza_schema_org, product);
        schemaOrg = replaceLinkPlaceholders(schemaOrg);
        schemaOrg = replaceBreadcrumbPlaceholders(schemaOrg, product);
        schemaOrg = replacePricePlaceholders(schemaOrg, viewData.product);
        tzaAttributes.schemaOrg = schemaOrg;

    } catch (e) {
        tzaAttributes.error = e.name + " - " + e.message;
    }

    viewData.tzaAttributes = tzaAttributes;
    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
