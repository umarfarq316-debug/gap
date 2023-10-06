"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var collections = require("*/cartridge/scripts/util/collections");
var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");

/**
 * Render logic for storefront.productTile component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge (must be serializable). This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();

    var content = context.content;

    // assemble component configuration in serializable manner
    var serializableModel = {
        productID: context.content && context.content.product ? context.content.product.ID : null,
        pview: "tile",
        showShade: "false",
        display: {
            swatches: true,
            ratings: content.displayRatings,
            productName: content.displayProductName,
            price: content.displayProductPrice,
            marketingFlags: content.displayMarketingFlag,
            outOfStockStatus: content.displayOutOfStockStatus
        }
    };
    
    serializableModel.isInStock = cartHelper.isProductInStock(serializableModel.productID)
    // attach all parameters coming through the modelIn extension
    collections.forEach(model.keySet(), function (key) {
        serializableModel[key] = model.get(key);
    });

    var remoteModel = new HashMap();
    remoteModel.data = JSON.stringify(serializableModel);

    var expires = new Date();
    expires.setMinutes(expires.getMinutes() + 15); // this handles overflow automatically
    response.setExpires(expires);
    // no need for vary-by as the template is rendered as remote include

    return new Template("experience/components/commerce_assets/product/remoteProductTile").render(remoteModel).text;
};
