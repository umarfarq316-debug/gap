'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
var ContentMgr = require('dw/content/ContentMgr');
var File = require('dw/io/File');
var URLUtils = require('dw/web/URLUtils');
var Site = require('dw/system/Site');

/**
 * @description Model of the media CRUD
 */
function MediaModel() {
    var currentSiteID = Site.current.ID;
    this.library = ContentMgr.getSiteLibrary().ID === 'Library' ? currentSiteID : ContentMgr.getSiteLibrary().ID;
    this.mediaDirectory = new File(File.LIBRARIES + File.SEPARATOR + this.library + File.SEPARATOR + 'default' + File.SEPARATOR + 'images' + File.SEPARATOR + 'bloglink');
    if (!this.mediaDirectory.exists()) {
        this.mediaDirectory.mkdirs();
    }
    this.params = request.httpParameterMap;
}

/**
 * @description Get Images of Library
 * @returns {Object} - images
 */
MediaModel.prototype.getLibraryImages = function () {
    var files = this.mediaDirectory.listFiles().toArray();
    files.sort(function (lhs, rhs) {
        return lhs.lastModified() < rhs.lastModified() ? 1 : -1;
    });
    var images = [];
    for (let i = 0; i < files.length; i++) {
        var image = files[i];
        var value = 'images/bloglink/' + image.name;
        var src = URLUtils.httpsStatic(URLUtils.CONTEXT_LIBRARY, this.library, value);
        images.push({
            id: image.name,
            name: image.name,
            value: value,
            src: src.toString()
        });
    }
    return images;
};

/**
 * @description Creates image from received multipart form data.
 * @param {string} field - field
 * @param {string} contentType - content type
 * @param {string} fileName - file name
 * @returns {Object} - status
 */
MediaModel.prototype.uploadImage = function () {
    var cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
    var mediaResources = JSON.parse(cmsHelpers.getResourcesJSON()).media;
    var status = {
        success: false,
        message: mediaResources.notificationUploadFail,
        failedToUploadImages: [],
        uploadedImages: []
    };
    var that = this;
    this.params.processMultipart(
        function (field, contentType, fileName) {
            if (fileName == null || fileName === '') {
                status.message = mediaResources.notificationUploadNoName;
                status.failedToUploadImages.push(fileName);
            }

            var fileData = new File(that.mediaDirectory.fullPath + File.SEPARATOR + fileName);

            if (fileData.exists()) {
                status.message = mediaResources.notificationAlreadyExists;
                status.failedToUploadImages.push(fileName);
            } else {
                fileData.createNewFile();
                status.success = true;
                status.uploadedImages.push({ id: fileName, name: fileName, src: URLUtils.httpsStatic(URLUtils.CONTEXT_LIBRARY, that.library, 'images/bloglink/' + fileName).toString() });
            }
            if (status.failedToUploadImages.length === 0) {
                status.message = mediaResources.notificationUpload;
            }
            return fileData;
        }
    );
    return status;
};

/**
 * @description this function delete image
 * @param {string} name - image name
 * @returns {Object} - resultObject
 */
MediaModel.prototype.deleteImage = function () {
    var result = false;
    var removeCounter = 0;
    var failedToRemoveImages = [];
    var imageList = JSON.parse(this.params.imageList.value);
    var that = this;

    if (!imageList.empty) {
        imageList.forEach(function (image) {
            if (!empty(image.name)) {
                var imageName = image.name;

                if (!empty(imageName)) {
                    var file = new File(that.mediaDirectory.fullPath + File.SEPARATOR + imageName);

                    if (file.exists()) {
                        result = file.remove();
                        if (result) {
                            removeCounter += 1;
                        } else {
                            failedToRemoveImages.push(imageName);
                        }
                    } else {
                        failedToRemoveImages.push(imageName);
                    }
                }
            }
        });
    }

    if (removeCounter === imageList.length) {
        result = true;
    } else {
        result = false;
    }
    var resultObject = {
        success: result,
        failedToRemoveImages: []
    };
    if (failedToRemoveImages.length !== imageList.length) {
        resultObject.success = true;
    }
    if (failedToRemoveImages.length > 0) {
        resultObject.failedToRemoveImages = failedToRemoveImages;
    }

    return resultObject;
};

module.exports = MediaModel;
