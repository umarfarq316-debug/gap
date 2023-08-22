'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
var Resource = require('dw/web/Resource');
var ISML = require('dw/template/ISML');
var cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
var params = request.httpParameterMap;
var ArticleModel = require('*/cartridge/models/articleModel');
var FolderModel = require('*/cartridge/models/folderModel');
var ContentMgr = require('dw/content/ContentMgr');
var Service = require('*/cartridge/scripts/services/bloglinkServices');
var MediaModel = require('*/cartridge/models/mediaModel');
var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');

var sessionUserName = session.getUserName();
if (sessionUserName === 'storefront') {
    var auth = Service.validateAuth(request.httpHeaders.get('authorization'));
    if (auth.error) {
        throw Error('Unauthorized Access');
    }
}

/**
 * @description JSON handler
 * @param {Object} object - received data
 */
function renderJSON(object) {
    response.setContentType('application/json');
    var json = JSON.stringify(object);
    response.writer.print(json);
}

/**
 * This functions renders initial CMS template
 */
function dashboard() {
    var blogFolder = ContentMgr.getFolder('Blogs');
    if (blogFolder === null) {
        var serviceStatus = Service.blogLinkJobExecute(Service.constants.JOB_CREATE_BLOGS_FOLDER);
        if (serviceStatus.error) {
            bloglinkLogger.error('Error in dashboard endpoint when trying to create the Blogs folder: {0}', serviceStatus.message);
        }
    }
    ISML.renderTemplate('dashboard', {
        resourcesJSON: cmsHelpers.getResourcesJSON(),
        globalUrlsJSON: cmsHelpers.getRoutesJSON(),
        blogSettings: cmsHelpers.getBlogSettings(),
        authorized: cmsHelpers.hasValidLicense()
    });
}

/**
 * @param {string} cid - content id
 */
function getArticle(cid) {
    var contentID = cid;
    var contentObject = ArticleModel.getArticle(contentID);
    if (!empty(contentObject)) {
        var articleObject = new ArticleModel(contentObject);
        var articleFolders = articleObject.getFolders();
        articleObject.featuredMedia = BlogHelper.parseStaticLink(articleObject.featuredMedia);
        if (!empty(articleFolders)) {
            articleObject.tags = articleFolders.tags;
            articleObject.categories = articleFolders.categories;
            renderJSON({
                data: articleObject,
                success: true
            });
        } else {
            renderJSON({
                message: Resource.msg('blog.error.showarticle', 'bloglink', null),
                success: false
            });
        }
    } else {
        renderJSON({
            message: Resource.msg('blog.error.showarticle', 'bloglink', null),
            success: false
        });
    }
}

/**
 * @param {string} cid - content id
 */
function showArticle() {
    getArticle(params.id.stringValue);
}

/**
 * Deletes article by id
 */
function deleteArticle() {
    var contentID = params.id.stringValue;
    var contentObject = ArticleModel.deleteArticle(contentID);
    if (!empty(contentObject)) {
        if (contentObject.success === true) {
            renderJSON({
                success: true
            });
        } else {
            renderJSON({
                message: Resource.msg('articles.errorCannotRemove', 'cms', null),
                success: false
            });
        }
        return;
    }

    renderJSON({
        message: Resource.msg('articles.errorCannotRemove', 'cms', null),
        success: false
    });
}

/**
 * Creates article
 */
function createArticle() {
    var contentObject = ArticleModel.createArticle();
    if (!empty(contentObject) && contentObject.success === true) {
        getArticle(contentObject.articleID);

        return;
    }

    renderJSON({
        message: Resource.msg('blog.error.createarticle', 'bloglink', null),
        success: false
    });
}

/**
 * Updated article
 */
function updateArticle() {
    var contentID = params.id.stringValue;
    var contentObject = ArticleModel.updateArticle(contentID);

    if (!empty(contentObject)) {
        for (var index in contentObject.tags) {
            if (Object.prototype.hasOwnProperty.call(contentObject.tags, index)) {
                var tag = contentObject.tags[index];
                if (tag.add && tag.add === true) {
                    ArticleModel.create(contentID, tag.id);
                } else if (tag.remove && tag.remove === true) {
                    ArticleModel.delete(contentID, tag.id);
                }
            }
        }

        for (var index2 in contentObject.category) {
            if (Object.prototype.hasOwnProperty.call(contentObject.category, index2)) {
                var cat = contentObject.category[index2];
                if (cat.add && cat.add === true) {
                    ArticleModel.create(contentID, cat.id);
                } else if (cat.remove && cat.remove === true) {
                    ArticleModel.delete(contentID, cat.id);
                }
            }
        }

        if (contentObject.success === true) {
            getArticle(contentObject.articleID);
            // Limit for quota 'api.dw.net.HTTPClient.send()' exceeded. Limit is 8, actual is 9.
        } else {
            renderJSON({
                message: Resource.msg('blog.error.updatearticle', 'bloglink', null),
                success: false
            });
        }
    } else {
        renderJSON({
            message: Resource.msg('blog.error.updatearticle', 'bloglink', null),
            success: false
        });
    }
}

/**
 * Function search and return article
 */
function articleSearch() {
    var contentObject = cmsHelpers.searchArticles();

    if (contentObject !== null) {
        renderJSON({
            data: contentObject,
            success: true
        });
    } else {
        renderJSON({
            message: Resource.msg('blog.error.articlesearch', 'bloglink', null),
            success: false
        });
    }
}

/**
 * Gets folder and renders as json
 * @param {string} fid folder id
 */
function show(fid) {
    var folderID = fid;
    var contentObject = FolderModel.getFolder(folderID);
    var folder = ContentMgr.getFolder(fid);
    if (!empty(contentObject)) {
        var folderObject = new FolderModel(contentObject);
        folderObject.articleCount = folder.content.length;
        renderJSON({
            data: folderObject,
            success: true
        });
    } else {
        renderJSON({
            message: Resource.msg('blog.error.show', 'bloglink', null),
            success: false
        });
    }
}

/**
 * Deletes tag or category folder
 */
function deleteTagOrCategory() {
    var folderID = params.id.stringValue;
    var contentObject = FolderModel.deleteFolder(folderID);
    if (!empty(contentObject)) {
        if (contentObject.success === true) {
            renderJSON({
                success: true
            });
        } else {
            renderJSON({
                message: Resource.msg('blog.error.delete', 'bloglink', null),
                success: false
            });
        }
    } else {
        renderJSON({
            message: Resource.msg('blog.error.delete', 'bloglink', null),
            success: false
        });
    }
}

/**
 * Creates folder
 * @param {string} isTag folder id
 */
function create(isTag) {
    var contentObject = FolderModel.createFolder(isTag);
    if (!empty(contentObject)) {
        if (contentObject.success === true) {
            show(contentObject.folderID);
        }
    } else {
        renderJSON({
            message: Resource.msg('blog.error.create', 'bloglink', null),
            success: false
        });
    }
}

/**
 * Updates folder
 */
function update() {
    var folderID = params.id.stringValue;
    var contentObject = FolderModel.updateFolder(folderID);
    if (!empty(contentObject)) {
        if (contentObject.success === true) {
            show(contentObject.ID);
        }
    } else {
        renderJSON({
            message: Resource.msg('blog.error.update', 'bloglink', null),
            success: false
        });
    }
}

/**
 * Searches folder
 * @param {string} isTag tag id
 */
function search(isTag) {
    var contentObject = cmsHelpers.searchFolders(isTag);
    if (contentObject.success) {
        renderJSON({
            data: contentObject.data,
            success: true
        });
    } else {
        renderJSON({
            message: Resource.msg('blog.error.search', 'bloglink', null),
            success: false
        });
    }
}

/**
 * @description Get Images of Library
 */
function getLibraryImages() {
    if (request.getHttpMethod() === 'GET') {
        var media = new MediaModel().getLibraryImages();
        renderJSON({
            success: true,
            data: media
        });
    }
}
/**
 * @description Creates image from received form data.
 */
function uploadImage() {
    var status = new MediaModel().uploadImage();
    renderJSON(status);
}
/**
 * @description this function delete image
 */
function deleteImage() {
    var status = new MediaModel().deleteImage();
    renderJSON(status);
}

/**
 * Function searches category
 */
function categorySearch() {
    search(false);
}

/**
 * Function searches tag
 */
function tagSearch() {
    search(true);
}

/**
 * Function renders tag
 */
function showTag() {
    show(params.id.stringValue);
}

/**
 * Function renders categories
 */
function showCategory() {
    show(params.id.stringValue);
}

/**
 * Function deletes tag
 */
function deleteTag() {
    deleteTagOrCategory();
}

/**
 * Function deletes category
 */
function deleteCategory() {
    deleteTagOrCategory();
}

/**
 * Function creates tag
 */
function createTag() {
    create(true);
}

/**
 * Function creates category
 */
function createCategory() {
    create(false);
}

/**
 * Function updates tag
 */
function updateTag() {
    update();
}

/**
 * Function updates category
 */
function updateCategory() {
    update();
}

/**
 * Returns a list of products that have ID or Name the same as the key provided
 */
function findProduct() {
    var key = request.httpParameterMap.key.stringValue || '';
    var products = cmsHelpers.findProductByKey(key);

    renderJSON({
        success: true,
        data: products
    });
}

dashboard.public = true;
showArticle.public = true;
deleteArticle.public = true;
createArticle.public = true;
updateArticle.public = true;
articleSearch.public = true;
showCategory.public = true;
categorySearch.public = true;
deleteCategory.public = true;
createCategory.public = true;
updateCategory.public = true;
tagSearch.public = true;
showTag.public = true;
deleteTag.public = true;
createTag.public = true;
updateTag.public = true;
getLibraryImages.public = true;
uploadImage.public = true;
deleteImage.public = true;
dashboard.public = true;
findProduct.public = true;

exports.Dashboard = dashboard;
exports.ShowArticle = showArticle;
exports.DeleteArticle = deleteArticle;
exports.CreateArticle = createArticle;
exports.UpdateArticle = updateArticle;
exports.ArticleSearch = articleSearch;
exports.ShowCategory = showCategory;
exports.CategorySearch = categorySearch;
exports.DeleteCategory = deleteCategory;
exports.CreateCategory = createCategory;
exports.UpdateCategory = updateCategory;
exports.ShowTag = showTag;
exports.TagSearch = tagSearch;
exports.DeleteTag = deleteTag;
exports.CreateTag = createTag;
exports.UpdateTag = updateTag;
exports.GetLibraryImages = getLibraryImages;
exports.UploadImage = uploadImage;
exports.DeleteImage = deleteImage;
exports.FindProduct = findProduct;
