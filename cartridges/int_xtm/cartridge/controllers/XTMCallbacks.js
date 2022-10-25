/**
* Controller responsible for handling callback response from XTM Platform
*
* @module  controllers/XTM
*/

'use strict';

var ISML = require('dw/template/ISML');

/**
 * projectCallback function
 *
 */
function projectCallback() {
    var params = request.httpParameterMap;
    var xtmJobId = params.xtmJobId.stringValue;
    var xtmProjectId = params.xtmProjectId.stringValue;

    if (xtmJobId) {
        var CustomObjectMgr = require('dw/object/CustomObjectMgr');
        dw.system.Transaction.wrap(function () { //eslint-disable-line
            var xtmJobCustom = CustomObjectMgr.createCustomObject('XTMTranslation', xtmJobId);
            xtmJobCustom.custom.projectId = xtmProjectId;
            xtmJobCustom.custom.siteId = dw.system.Site.getCurrent().ID; //eslint-disable-line
        });
        require('*/cartridge/scripts/helpers/xtmOcapiHelper').runJob('XTM-DownloadAndImportFiles');
    }
    ISML.renderTemplate('callbacks/success');
}

/**
 * projectCallbackImages function
 *
 */
function projectCallbackImages() {
    var params = request.httpParameterMap;
    var xtmProjectId = params.xtmProjectId.stringValue;

    if (xtmProjectId) {
        var CustomObjectMgr = require('dw/object/CustomObjectMgr');
        var existingCustomObject = CustomObjectMgr.getCustomObject('XTMTranslation', xtmProjectId);
        if (!existingCustomObject) {
            dw.system.Transaction.wrap(function () { //eslint-disable-line
                var xtmJobCustom = CustomObjectMgr.createCustomObject('XTMTranslation', xtmProjectId);
                xtmJobCustom.custom.projectId = xtmProjectId;
                xtmJobCustom.custom.projectType = 'library';
                xtmJobCustom.custom.siteId = dw.system.Site.getCurrent().ID; //eslint-disable-line
            });
            require('*/cartridge/scripts/helpers/xtmOcapiHelper').runJob('XTM-DownloadAndImportFiles');
        }
    }
    ISML.renderTemplate('callbacks/success');
}

/**
 * generateTargetFiles function
 *
 */
function generateTargetFiles() {
    var params = request.httpParameterMap;
    var projectId = params.xtmProjectId.stringValue;
    if (projectId) {
        try {
            //eslint-disable-next-line
            var generateTargetFilesResponse = require('*/cartridge/scripts/services/xtmProjectServiceInit').generateTargetFiles({
                projectID: projectId
            });
        } catch (e) {
            ISML.renderTemplate('callbacks/success');
        }
    }
    ISML.renderTemplate('callbacks/success');
}

module.exports.ProjectCallback = projectCallback;
module.exports.ProjectCallback.public = true;

module.exports.ProjectCallbackImages = projectCallbackImages;
module.exports.ProjectCallbackImages.public = true;

module.exports.ProjectCallbackAnalysis = generateTargetFiles;
module.exports.ProjectCallbackAnalysis.public = true;
