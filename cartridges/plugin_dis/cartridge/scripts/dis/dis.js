"use strict";

var Logger = require("dw/system/Logger");
var Site = require("dw/system/Site");

function MediaFile(mediaFile) {
    this.mediaFile = mediaFile;
}

MediaFile.prototype.setTransformationObject = function (transformationObject) {
    this.transformationObject = transformationObject;
};

MediaFile.prototype.setBaseURL = function (baseURL) {
    this.baseURL = baseURL;
};

MediaFile.prototype.getAlt = function () {
    return this.mediaFile.getAlt();
};

MediaFile.prototype.getTitle = function () {
    return this.mediaFile.getTitle();
};

MediaFile.prototype.getURL = function () {
    var imageURL = this.mediaFile.getURL().toString();

    if (this.transformationObject) {
        imageURL = this.mediaFile.getImageURL(this.transformationObject).toString();
    }

    if (this.baseURL) {
        var replaceValue = this.baseURL.replace(/\/$/, "") + "/on/demandware.static/";
        imageURL = imageURL.replace(/^.*\/on\/demandware\.static\//, replaceValue);
    }

    return imageURL;
};

MediaFile.prototype.getAbsURL = function () {
    var imageURL = this.mediaFile.getAbsURL().toString();

    if (this.transformationObject) {
        imageURL = this.mediaFile.getAbsImageURL(this.transformationObject).toString();
    }

    if (this.baseURL) {
        var replaceValue = this.baseURL.replace(/\/$/, "") + "/on/demandware.static/";
        imageURL = imageURL.replace(/^.*\/on\/demandware\.static\//, replaceValue);
    }

    return imageURL;
};

module.exports.getImages = function (product, type) {
    var currentSite = Site.getCurrent();

    var disConfig;
    try {
        disConfig = JSON.parse(currentSite.getCustomPreferenceValue("disConfig") || "{}");
    } catch (e) {
        Logger.error("[dis.js] Failed to parse disConfig!");
        return product
            .getImages(type)
            .toArray()
            .map(function (mediaFile) {
                return new MediaFile(mediaFile);
            });
    }

    if (!Object.prototype.hasOwnProperty.call(disConfig, type)) {
        return product
            .getImages(type)
            .toArray()
            .map(function (mediaFile) {
                return new MediaFile(mediaFile);
            });
    }

    var disSourceViewType = currentSite.getCustomPreferenceValue("disSourceViewType");
    if (!disSourceViewType) {
        Logger.error("[dis.js] Missing disSourceViewType!");
        return product
            .getImages(type)
            .toArray()
            .map(function (mediaFile) {
                return new MediaFile(mediaFile);
            });
    }

    return product
        .getImages(disSourceViewType)
        .toArray()
        .map(function (mediaFile) {
            var newMediaFile = new MediaFile(mediaFile);
            newMediaFile.setTransformationObject(disConfig[type]);
            newMediaFile.setBaseURL(currentSite.getCustomPreferenceValue("disBaseURL"));
            return newMediaFile;
        });
};
