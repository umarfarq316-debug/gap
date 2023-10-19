'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

const ISML = require('dw/template/ISML');
const Logger = require('dw/system/Logger').getLogger('BloglinkLogger', 'BloglinkLogger');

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
    const templateNameHead = 'hooks/bloglinkAfterHead';
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper.js');
    const PreferenceModel = require('*/cartridge/models/preference');
    const preferences = new PreferenceModel();
    const imageAspectRatio = BlogHelper.getImageAspectRatio(preferences.BlogLinkImageAspectRatio.value);
    const imageObjectFit = preferences.BlogLinkImageObjectFit.value;

    try {
        ISML.renderTemplate(templateNameHead, {
            imageAspectRatio: imageAspectRatio,
            imageObjectFit: imageObjectFit
        });
    } catch (e) {
        Logger.error('Error while rendering template ' + templateNameHead);
    }
}

/**
* Renders the template for the blog link after the footer
*/
function afterFooter() {
    const templateNameFooter = 'hooks/bloglinkAfterFooter';
    try {
        ISML.renderTemplate(templateNameFooter);
    } catch (e) {
        Logger.error('Error while rendering template ' + templateNameFooter);
    }
}

exports.afterFooter = afterFooter;
exports.htmlHead = htmlHead;
