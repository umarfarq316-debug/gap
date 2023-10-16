'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

(function ($) {
    /**
     * @description BlogLinkModuleConfiguration constructor
     */
    const bmMainCategories = require('./blogLinkFormActions/bmMainCategories.js');
    const bmMultiBlog = require('./blogLinkFormActions/bmMultiBlog.js');
    const bmMultiLanguage = require('./blogLinkFormActions/bmMultiLanguage.js');
    const bmPopularPosts = require('./blogLinkFormActions/bmPopularPosts.js');
    const bmValidation = require('./blogLinkFormActions/bmValidation.js');
    const BlogLinkModuleConfiguration = {};

    BlogLinkModuleConfiguration.initMainCategories = bmMainCategories.init;
    BlogLinkModuleConfiguration.initMultiBlog = bmMultiBlog.init;
    BlogLinkModuleConfiguration.initMultiLanguage = bmMultiLanguage.init;
    BlogLinkModuleConfiguration.initPopularPosts = bmPopularPosts.init;
    BlogLinkModuleConfiguration.initValidation = bmValidation.init;

    $(document).ready(function () {
        Object.keys(BlogLinkModuleConfiguration).forEach(function (key) {
            // initialize functions
            BlogLinkModuleConfiguration[key]();
        });
    });
}(window.jQuery));
