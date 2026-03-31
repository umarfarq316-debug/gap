var ProductMgr = require("dw/catalog/ProductMgr");
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');

// dw.ocapi.shop.product.modifyGETResponse
exports.modifyGETResponse = function (scriptProduct, doc) {
    if (request.isSCAPI()) {
        try {
            if (doc.variants && doc.variants.length > 0) {
                var variantsArray;
                if (doc.variants instanceof dw.util.ArrayList) {
                    variantsArray = Array.prototype.slice.call(doc.variants);
                } else {
                    variantsArray = doc.variants;
                }
                variantsArray.forEach(function (variant) {
                    var variantProduct = ProductMgr.getProduct(variant.productId);
                    if (variantProduct) {
                        var availabilityModel = variantProduct.getAvailabilityModel();
                        var atsValue = 0;
                        if (availabilityModel) {
                            var inventoryRecord = availabilityModel.inventoryRecord;
                            if (inventoryRecord) {
                                if (inventoryRecord.perpetual) {
                                    atsValue = 999;
                                } else {
                                    atsValue = inventoryRecord.ATS ? inventoryRecord.ATS.value : 0;
                                }
                            }
                        }
                        variant.c_ats = atsValue;
                    } else {
                        // Product not found
                        variant.c_ats = 0;
                    }
                });
            }

        } catch (error) {
            Logger.error('Error in  dw.ocapi.shop.product.modifyGETResponse hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}