'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
const ContentMgr = require('dw/content/ContentMgr');

/**
 * Renders the page
 * @param {dw.experience.PageScriptContext} context The page script context object.
 * @param {dw.util.HashMap} modelIn The model
 * @returns {string} The rendered page
 */
module.exports.render = function (context, modelIn) {
    const model = modelIn || new HashMap();

    const page = context.page;
    model.page = page;
    model.regions = PageRenderHelper.getRegionModelRegistry(page);
    const folder = ContentMgr.getFolder(context.content.folderId);
    model.CurrentPageMetaData = PageRenderHelper.getPageMetaData(page);
    if (!empty(folder)) {
        model.CurrentPageMetaData = PageRenderHelper.getPageMetaData(folder);
        if (model.CurrentPageMetaData.title === null) {
            model.CurrentPageMetaData.title = folder.displayName;
        }
    }
    model.folderId = context.content.folderId;
    if (PageRenderHelper.isInEditMode()) {
        const HookManager = require('dw/system/HookMgr');
        HookManager.callHook('app.experience.editmode', 'editmode');
        model.resetEditPDMode = true;
    }

    // render the page
    return new Template('experience/pages/bloglinkFolderLayout').render(model).text;
};
