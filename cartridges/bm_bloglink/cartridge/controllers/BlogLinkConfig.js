'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
var Transaction = require('dw/system/Transaction');
var URLUtils = require('dw/web/URLUtils');
var ISML = require('dw/template/ISML');
var PreferenceModel = require('*/cartridge/models/preference');
var csrfProtection = require('dw/web/CSRFProtection');
var cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
var Service = require('*/cartridge/scripts/services/bloglinkServices');
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');

/**
 * Controller for managing the BM BlogLINK module
 * @module controllers/BlogLinkConfig
 */

var sessionUserName = session.getUserName();
if (sessionUserName === 'storefront') {
    var auth = Service.validateAuth(request.httpHeaders.get('authorization'));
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
    var tempArray = [];

    array.forEach(function (value) {
        tempArray.push(value);
    });

    return tempArray;
}

exports.Config = function () {
    var form = session.forms.bloglinkconfig;
    var preference = new PreferenceModel();
    var validateRequest = csrfProtection.validateRequest();
    if (!validateRequest) {
        ISML.renderTemplate('csrfFail');
        return;
    }
    if (!empty(form.submittedAction)) {
        if (!form.valid) {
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
    } else {
        form.clearFormElement();
        form.copyFrom(preference);
        form.populararticles.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkPopularPosts));
        form.maincategories.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkMainCategories));
        form.multiblogs.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkSetOfFeedUrl));
        form.multilanguage.value = JSON.stringify(arrayLikeToArray(preference.BlogLinkMultiLanguage));
    }

    ISML.renderTemplate('bloglink/config', {
        navigation: 'config',
        authorized: cmsHelpers.hasValidLicense(),
        form: form
    });
};

module.exports.Config.public = true;
