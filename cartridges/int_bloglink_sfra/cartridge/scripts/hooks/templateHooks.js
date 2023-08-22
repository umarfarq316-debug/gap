'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

var ISML = require('dw/template/ISML');
var Logger = require('dw/system/Logger').getLogger('BloglinkLogger', 'BloglinkLogger');

/**
 * Example template-based hook
 * Should be executed after page head
 * Renders a template result. No value return is expected.
 * Platform hook execution results in all registered hooks being executed, regardless of any return value.
 * For this to execute, a cartridge's hooks.json must register app.template.htmlHead hook.
 * @param {Object} params Parameters from the template
 */
function htmlHead() {
    // NOTE: Template naming is still important, ensure your template is unique
    // Otherwise, an unexpected template may be rendered based on cartridge path
    var templateName = 'hooks/bloglinkAfterHead';
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper.js');
    var PreferenceModel = require('*/cartridge/models/preference');
    var preferences = new PreferenceModel();
    var imageAspectRatio = BlogHelper.getImageAspectRatio(preferences.BlogLinkImageAspectRatio.value);
    var imageObjectFit = preferences.BlogLinkImageObjectFit.value;

    try {
        ISML.renderTemplate(templateName, {
            imageAspectRatio: imageAspectRatio,
            imageObjectFit: imageObjectFit
        });
    } catch (e) {
        Logger.error('Error while rendering template ' + templateName);
    }
}

exports.htmlHead = htmlHead;
