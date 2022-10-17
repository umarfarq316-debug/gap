"use strict";

/**
 * @namespace customerService
 */

var server = require("server");

var ContentMgr = require("dw/content/ContentMgr");
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var Logger = require("dw/system/Logger");

/**
 * CustomerService-HelpPage : This endpoint is used to render landing page for customer Service
 * @name CustomerService-HelpPage
 * @function
 * @memberof CustomerService
 * @param {querystringparameter} - Contains folder id- fid, content id- cid
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get("HelpPage", function (req, res, next) {
    var contactContentId = req.querystring.cid;
    var contactContent = ContentMgr.getContent(contactContentId);
    var rootFolder = ContentMgr.getFolder(req.querystring.fid);
    var subFolders;
    var rootFolderId;
    var landingTemplate;
    var folders = [];

    if (!empty(rootFolder)) {
        subFolders = rootFolder.getSubFolders();
        rootFolderId = rootFolder.getID();
        landingTemplate = rootFolder.template;
    }

    if (!empty(subFolders)) {
        var subFoldersArray = subFolders.toArray();

        for (let i = 0; i < subFoldersArray.length; i++) {
            var folder = {
                folderId: subFoldersArray[i].getID(),
                displayName: subFoldersArray[i].getDisplayName()
            };
            folders.push(folder);
        }
    }

    var landingUrl = URLUtils.url("CustomerService-HelpPage", "fid", req.querystring.fid, "cid", req.querystring.cid).toString();

    if (landingTemplate) {
        res.render(landingTemplate, {
            folders: folders, contactContent: contactContent, contactContentId: contactContentId, rootFolderId: rootFolderId, breadcrumbs: [
                {
                    htmlValue: Resource.msg("breadcrumb.home", "customerService", null),
                    url: URLUtils.url("Home-Show").toString()
                },
                {
                    htmlValue: Resource.msg("breadcrumb.customer.service", "customerService", null),
                    url: landingUrl
                }
            ],
        });
    } else {
        Logger.warn("Content asset with ID {0} is offline", req.querystring.fid);
        res.render("/components/content/offlineContent");
    }

    next();
});

/**
 * CustomerService-ShowContent : This endpoint is used to render contents of the folder
 * @name CustomerService-ShowContent
 * @function
 * @memberof CustomerService
 * @param {querystringparameter} - Contains folder id- fid, content id- cid
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get("ShowContent", function (req, res, next) {
    var ContentModel = require("*/cartridge/models/content");
    var contactContentId = req.querystring.csid;
    var contactContent = ContentMgr.getContent(contactContentId);
    var apiContent = ContentMgr.getContent(req.querystring.cid);
    var landingUrl = URLUtils.url("CustomerService-HelpPage", "fid", req.querystring.fid, "cid", contactContentId).toString();
    var rootFolder = ContentMgr.getFolder(req.querystring.fid);
    var subFolders;
    var rootFolderId;
    var folders = [];

    if (!empty(rootFolder)) {
        subFolders = rootFolder.getSubFolders();
        rootFolderId = rootFolder.getID();
    }

    if (!empty(subFolders)) {
        var subFoldersArray = subFolders.toArray();

        for (let i = 0; i < subFoldersArray.length; i++) {
            var folder = {
                folderId: subFoldersArray[i].getID(),
                displayName: subFoldersArray[i].getDisplayName()
            };
            folders.push(folder);
        }
    }

    if (apiContent) {
        var content = new ContentModel(apiContent, "content/contentAsset");

        if (content.template) {
            res.render(content.template, {
                content: content, url: landingUrl, contactContent: contactContent, contactContentId: contactContentId, rootFolderId: rootFolderId, folders: folders, breadcrumbs: [
                    {
                        htmlValue: Resource.msg("breadcrumb.home", "customerService", null),
                        url: URLUtils.url("Home-Show").toString()
                    },
                    {
                        htmlValue: Resource.msg("breadcrumb.customer.service", "customerService", null),
                        url: landingUrl
                    },
                    {
                        htmlValue: content.name
                    }
                ],
            });
        } else {
            Logger.warn("Content asset with ID {0} is offline", req.querystring.cid);
            res.render("/components/content/offlineContent");
        }
    } else {
        Logger.warn("Content asset with ID {0} was included but not found", req.querystring.cid);
    }

    next();
});

module.exports = server.exports();
