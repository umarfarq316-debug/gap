/**
* Add Altezza attributes to viewData for category page requests
*
* @module  controllers/Search
*/
"use strict";

var server = require("server");
server.extend(module.superModule);

var URLUtils = require("dw/web/URLUtils");

function makeCanonical(target) {
    var canonical;
    if (target) {
        if (target.indexOf("https://") == 0 || target.indexOf("http://") == 0) {
            canonical = target;
        } else {
            //if canonical is not an absolute url, treat it as a category id
            canonical = URLUtils.https("Search-Show", "cgid", target).toString();
        }
    }

    return canonical;
}

function replaceImagePlaceholders(text, category) {
    if (!text) return text;

    var placeholderPattern = /\[\[image::category::(.*?)\]\]/g ;

    var defaultImage;
    try {
        defaultImage = category.getImage().getHttpsURL().toString();
    } finally {
        if (!defaultImage) defaultImage = "imageNotFound.jpg";
    }

    return text.replace(placeholderPattern, function (match, image) {
        if (image) {
            if (image.indexOf("/images/") != -1 && defaultImage.indexOf("/images/") != -1) {
                var imageName = image.substring(image.indexOf("/images"));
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

function replaceBreadcrumbPlaceholders(text, category) {
    if (!text) return text;

    var placeholderPattern = /"?\[\[breadcrumb\]\]"?/g ;

    return text.replace(placeholderPattern, function () {
        var breadcrumb = {};
        var itemList = [];
        if (category) {
            itemList.push({name: category.displayName, url: URLUtils.https("Search-Show", "cgid", category.ID).toString()});
            var parentCategory = category.parent;
            while (parentCategory && parentCategory.ID !== "root") {
                itemList.push({ name: parentCategory.displayName, url: URLUtils.https("Search-Show", "cgid", parentCategory.ID).toString()});
                parentCategory = parentCategory.parent;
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

server.append("Show", function (req, res, next) {
    var viewData = res.getViewData();
    var tzaAttributes = {};
    try {
        var category = viewData.productSearch.productSearch.category;
        var custom = category.custom;

        tzaAttributes.canonicalUrl = makeCanonical(custom.tza_canonical) ;
        tzaAttributes.h1 = custom.tza_h1 ;
        tzaAttributes.metaTitle = custom.tza_metatitle ;
        tzaAttributes.metaDescription = custom.tza_metadescription ;
        tzaAttributes.noIndex = custom.tza_noindex ;
        tzaAttributes.openGraph = replaceImagePlaceholders(custom.tza_opengraph, category) ;

        var schemaOrg = replaceImagePlaceholders(custom.tza_schema_org, category) ;
        schemaOrg = replaceLinkPlaceholders(schemaOrg) ;
        schemaOrg = replaceBreadcrumbPlaceholders(schemaOrg, category) ;
        tzaAttributes.schemaOrg = schemaOrg;

    } catch (e) {
        tzaAttributes.error = e.name + " - " + e.message;
    }

    viewData.tzaAttributes = tzaAttributes;
    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
