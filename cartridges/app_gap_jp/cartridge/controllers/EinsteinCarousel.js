'use strict';

/**
 * @namespace EinsteinCarousel
 */

var server = require('server');
server.extend(module.superModule);
var Template = require('dw/util/Template');
var ProductMgr = require('dw/catalog/ProductMgr');
var HashMap = require('dw/util/HashMap');

/**
 * EinsteinCarousel-Load : This endpoint is used to populate the model with information needed to display a carousel with product tiles based on einstein recommendations
 * @name Base/EinsteinCarousel-Load
 * @function
 * @memberof EinsteinCarousel
 * @param {querystringparameter} - limit - a number representing the max number of recommendations that are being request for displaying in the carousel
 * @param {querystringparameter} - components - an array of objects that represent attributes configured in the BM for this page designer component
 * @param {category} - non-sensitive
 * @param {serverfunction} - get
 */
server.replace('Load', function (req) {
    var newFactory = require('*/cartridge/scripts/factories/product');
    var URLUtils = require('dw/web/URLUtils');
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var brand = require("*/cartridge/scripts/helpers/brand");
    var cartHelpers = require("*/cartridge/scripts/cart/cartHelpers");
    var components = (JSON.parse(req.querystring.components));
    var recommender = req.querystring.recommender;

    var limit = parseInt(req.querystring.limit, 10);
    var successfulrenderings = 0;
    components.forEach(function (component) {
        if (limit <= successfulrenderings) {
            return;
        }
        var model = new HashMap();
        model.index = successfulrenderings;
        model.recommender = recommender;
        model.enableSwatch =  preferences.getBrandValueFromJson("enableSwatch");
        model.showOnPLPPage = true;
        model.showShade = 'false';
        model.isGAPBrand = brand.isGAPBrand();

        if (component.model.type === 'product') {
            var product = ProductMgr.getProduct(component.model.id);
            if (!product) {
                return false;
            }
            var productMaster = (product.master || product.variationGroup) ? product : product.getVariationModel().getMaster();
            var availabilityStatus = cartHelpers.isProductInStock(productMaster.ID);
            if (availabilityStatus) {
                model.apiProduct = product;
                model.product = newFactory.get({ pid: component.model.id, pview: 'tile' });
                model.urls = {
                    product: URLUtils.url('Product-Show', 'pid', component.model.id, "mlink", component.mlink).relative().toString(),
                    quickView: URLUtils.url('Product-ShowQuickView', 'pid', component.model.id, "mlink", component.mlink).relative().toString()
                };
                model.display = {
                    swatches: component.swatches,
                    ratings: component.displayratings,
                    xs: component.classxs,
                    sm: component.classsm,
                    md: component.classmd,
                    productName: component.productname ? component.productname : false,
                    price : component.price ? component.price : false,
                    marketingFlags : component.marketingflag ? component.marketingflag : false,
                    showQuickView : true
                };
    
                if (successfulrenderings === 0) {
                    model.additionalClass = 'active';
                }
                var template = new Template('experience/components/' + component.template);
                var renderedTemplate = template.render(model);
                response.writer.print(renderedTemplate.text); // eslint-disable-line no-undef
                successfulrenderings++;
            }
        }
    });
});

module.exports = server.exports();
