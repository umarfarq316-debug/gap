'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
const Transaction = require('dw/system/Transaction');
const URLUtils = require('dw/web/URLUtils');
const ISML = require('dw/template/ISML');
const PreferenceModel = require('*/cartridge/models/preference');
const csrfProtection = require('dw/web/CSRFProtection');
const cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
const Service = require('*/cartridge/scripts/services/bloglinkServices');
const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');

/**
 * Controller for managing the BM BlogLINK module
 * @module controllers/BlogLinkConfig
 */

const sessionUserName = session.getUserName();
if (sessionUserName === 'storefront') {
    const auth = Service.validateAuth(request.httpHeaders.get('authorization'));
    if (auth.error) {
        throw Error('Unauthorized Access');
    }
}

/**
 * Convert array like object to array
 * @param {Array} array - array like object
 * @return {Array} - array
 */
function arrayLikeToArray(array) {
    const tempArray = [];

    array.forEach(function (value) {
        tempArray.push(value);
    });

    return tempArray;
}

/**
* Sets default values for the BlogLinkConfig form
* @param {Object} form - the form object
*/
function setDefaultValues(form) {
    if (empty(form.populararticles.value)) {
        form.populararticles.value = '[]';
    }
    if (empty(form.maincategories.value)) {
        form.maincategories.value = '[]';
    }
    if (empty(form.multilanguage.value)) {
        form.multilanguage.value = '[]';
    }
    if (empty(form.multiblogs.value)) {
        form.multiblogs.value = '[]';
    }
}

/**
* Handles the submitted action from the configuration form
* @param {dw.web.Form} form - the configuration form
* @param {dw.object.CustomAttributes} preference - the configuration preference
* @returns {void}
*/
function handleSubmittedAction(form, preference) {
    if (!form.valid) {
        setDefaultValues(form);
    }

    if (form.valid) {
        try {
            Transaction.wrap(function () {
                form.copyTo(preference);
                preference.BlogLinkPopularPosts = JSON.parse(form.populararticles.value);
                preference.BlogLinkMainCategories = JSON.parse(form.maincategories.value);
                preference.BlogLinkMultiLanguage = JSON.parse(form.multilanguage.value);
                preference.BlogLinkSetOfFeedUrl = JSON.parse(form.multiblogs.value);
            });
        } catch (error) {
            bloglinkLogger.error('Error when trying to save the configuration: {0}', error);
        }
    }

    response.redirect(URLUtils.url('BlogLinkConfig-Config').appendCSRFTokenBM());
}

/**
* Handles the default action for the given form and preference
* @param {dw.web.Form} form - the form to be handled
* @param {dw.object.CustomAttributes} preference - the associated preference object
*/
function handleDefaultAction(form, preference) {
    form.clearFormElement();
    form.copyFrom(preference);
    form.populararticles.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkPopularPosts));
    form.maincategories.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkMainCategories));
    form.multiblogs.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkSetOfFeedUrl));
    form.multilanguage.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkMultiLanguage));
}

exports.Config = function () {
    const form = session.forms.bloglinkconfig;
    const preference = new PreferenceModel();
    const validateRequest = csrfProtection.validateRequest();

    if (!validateRequest) {
        ISML.renderTemplate('csrfFail');
        return;
    }

    if (!empty(form.submittedAction)) {
        handleSubmittedAction(form, preference);
    } else {
        handleDefaultAction(form, preference);
    }

    ISML.renderTemplate('bloglink/config', {
        navigation: 'config',
        authorized: cmsHelpers.hasValidLicense(),
        form: form
    });
};

module.exports.Config.public = true;
