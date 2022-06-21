"use strict";

/**
 * @namespace Search
 */

var server = require("server");
server.extend(module.superModule);

/**
* Search-ShowResetLink : This end point is used to re-render (ajax) the reset link button on the PLP page.
 *
 * @name GAP_JP/Search-ShowResetLink
 * @function
 * @memberof Search
 * @param {querystringparameter} - cgid - Category ID
 * @param {querystringparameter} - q - query string a shopper is searching for
 * @param {querystringparameter} - prefn1, prefn2 ... prefn(n) - Names of the selected preferences e.g. refinementColor. These will be added to the query parameters only when refinements are selected
 * @param {querystringparameter} - prefv1, prefv2 ... prefv(n) - Values of the selected preferences e.g. Blue. These will be added to the query parameters only when refinements are selected
 * @param {querystringparameter} - pmin - preference for minimum amount
 * @param {querystringparameter} - pmax - preference for maximum amount
 * @param {querystringparameter} - resetUrl - URL to reset all the applied filters
 * @param {serverfunction} - get
 */
server.get("ShowResetLink", function (req, res, next) {
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var refinementsHelper = require("*/cartridge/scripts/helpers/refinements");

    var result = searchHelper.search(req, res);
    var resetUrl = req.querystring.resetUrl;
    var isResetLinkVisible = refinementsHelper.isResetLinkVisible(result.productSearch, resetUrl);

    res.render("search/components/resetLink", {
        productSearch: result.productSearch,
        isResetLinkVisible: isResetLinkVisible
    });

    return next();
});

module.exports = server.exports();
