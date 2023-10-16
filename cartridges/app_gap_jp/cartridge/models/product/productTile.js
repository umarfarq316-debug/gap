"use strict";

var decorators = require("*/cartridge/models/product/decorators/index");
var promotionCache = require("*/cartridge/scripts/util/promotionCache");
var Resource = require("dw/web/Resource");


/**
 * Decorate product with product tile information
 * @param {Object} product - Product Model to be decorated
 * @param {dw.catalog.Product} apiProduct - Product information returned by the script API
 * @param {string} productType - Product type information
 *
 * @returns {Object} - Decorated product model
 */
module.exports = function productTile(product, apiProduct, productType) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var productSearchHit = productHelper.getProductSearchHit(apiProduct);
    decorators.base(product, apiProduct, productType);
    
    if (productSearchHit && (productSearchHit.maxPrice.value > 0) && (productSearchHit.minPrice.value > 0)) {
        decorators.searchPrice(product, productSearchHit, promotionCache.promotions, productHelper.getProductSearchHit);    
    } else if ((apiProduct && apiProduct.priceModel.maxPrice.value > 0 && apiProduct.priceModel.minPrice.value > 0)) {
        decorators.price(product, apiProduct, promotionCache.promotions);
    }  
    decorators.images(product, apiProduct, { types: ["hi-res"], quantity: "all" });
    decorators.ratings(product);
    if (productType === "set") {
        decorators.setProductsCollection(product, apiProduct);
    }

    if (productSearchHit) {
        decorators.searchVariationAttributes(product, productSearchHit);
    }
    
    if (product.images["hi-res"]) {
        if (product.variationAttributes && product.variationAttributes[0].values[0] && product.variationAttributes[0].values.length > 0) {
            product.images["hi-res"][0].url =  product.variationAttributes[0].values[0].images.hires[0].url;
        }        
    }

    if (session.custom.brand === Resource.msg("global.brand.bananarepublic", "common", null)) {
        decorators.plpflags(product, apiProduct);
    } else {
        decorators.flags(product, apiProduct);
    }
    decorators.sizeGuide(product, apiProduct);

    decorators.availability(product, 1, apiProduct.minOrderQuantity.value, apiProduct.availabilityModel);

    return product;
};
