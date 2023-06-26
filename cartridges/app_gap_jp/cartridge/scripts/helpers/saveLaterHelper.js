"use strict";

var cookieUtils = require("*/cartridge/scripts/helpers/cookieUtils");

// to add the pid and qty in the save later list
function updateSaveLaterList(pid, qty, req, currentBasket, lineItems) {
    var Site = require("dw/system/Site");
    var Transaction = require("dw/system/Transaction");
    var BasketMgr = require("dw/order/BasketMgr");
    var maxListSize = Site.getCurrent().getCustomPreferenceValue("saveLaterListLength");
    var cookieSaveLaterString = getSaveLaterList(req);
    var customer = req.currentCustomer || null;
    var cookieSaveLaterList = [];
    var saveForLater = [];
    var productLineItems;
    if (pid && qty && empty(lineItems)) {
        currentBasket = BasketMgr.getCurrentBasket();
        productLineItems = currentBasket.getAllProductLineItems(pid);   
    } else {
        productLineItems = lineItems;
    }
    for (var i = 0; i < productLineItems.length; i++) {
        var item = productLineItems[i];
        qty = item.quantityValue;
        pid = item.productID;
        if (empty(cookieSaveLaterString)) {
            if (productLineItems.length == 1) {
                var list = pid+"|"+qty;
                if (customer != null && customer.raw.externallyAuthenticated) {
                    Transaction.wrap(function () {
                        customer.raw.profile.getCustom().saveLaterList = list ;
                    });
                } else {
                    cookieUtils.setSaveLaterList(list);
                }
                return list; 
            } else {
                saveForLater.push(pid+"|"+qty);
                if (productLineItems.length - 1 == i) {
                    if (saveForLater.length > maxListSize) {
                        saveForLater.splice(0, saveForLater.length - maxListSize);
                    }
                    if (customer != null && customer.raw.externallyAuthenticated) {
                        Transaction.wrap(function () {
                            customer.raw.profile.getCustom().saveLaterList = saveForLater.toString() ;
                        });
                    }
                    else {
                        cookieUtils.setSaveLaterList(saveForLater);
                    }
                }
            }
        } else {
            var saveLaterList =[];
            var pidInCookie = false;

            if (cookieSaveLaterString.includes(",")) {
                cookieSaveLaterList= cookieSaveLaterString.split(",");

                if (cookieSaveLaterList.length == maxListSize) {
                    cookieSaveLaterList.splice(0, 1);
                }
            }
            else {
                cookieSaveLaterList.push(cookieSaveLaterString);
            }

            for (let i = 0; i < cookieSaveLaterList.length; i++) {
                var cookiePid = getPidOrQty(cookieSaveLaterList[i]).pid;
                var cookieQty = getPidOrQty(cookieSaveLaterList[i]).qty;

                if (cookiePid == pid) {
                    cookieQty += qty;
                    pidInCookie = true;
                } 
                saveLaterList.push(cookiePid+"|"+cookieQty);
            }

            if (!pidInCookie) {
                saveLaterList.push(pid+"|"+qty);
            }

            if (customer != null && customer.raw.externallyAuthenticated) {
                Transaction.wrap(function () {
                    customer.raw.profile.getCustom().saveLaterList = saveLaterList.toString() ;
                });
            }
            else {
                cookieUtils.setSaveLaterList(saveLaterList);
            }
            cookieSaveLaterString = saveLaterList.toString();
        }
    }
    if (!empty(saveForLater)) {
        return saveForLater.toString();
    } else {
        return saveLaterList.toString();
    }
}

// obtain the list from the cookie in the array format
function getSaveLaterList(req) {
    var Transaction = require("dw/system/Transaction");
    var Site = require("dw/system/Site");
    var maxListSize = Site.getCurrent().getCustomPreferenceValue("saveLaterListLength")||10;
    var customer = req.currentCustomer ? req.currentCustomer : null ;
    var profileSaveLaterString = customer && customer.raw.profile ? customer.raw.profile.getCustom().saveLaterList : [] ;
    var profileSaveLaterList = profileSaveLaterString && profileSaveLaterString.includes(",") ? profileSaveLaterString.split(",") : [profileSaveLaterString];
    var cookieSaveLaterString = cookieUtils.getCookieSaveLaterList() || null ;
    var cookieSaveLaterList = [];

    if (!empty(cookieSaveLaterString)) {
        cookieSaveLaterList = cookieSaveLaterString.includes(",") ? cookieSaveLaterString.split(",") : [cookieSaveLaterString];
    }

    if (!empty(profileSaveLaterString) && profileSaveLaterList.length!=0) {

        if (profileSaveLaterList.length < maxListSize && cookieSaveLaterList.length != 0) {
            var saveLaterLength = profileSaveLaterList.length >  cookieSaveLaterList.length ? profileSaveLaterList.length - cookieSaveLaterList.length :cookieSaveLaterList.length -profileSaveLaterList.length;

            for (let j = 0; j < (saveLaterLength <= cookieSaveLaterList.length ?saveLaterLength:cookieSaveLaterList.length) ; j++) {
                profileSaveLaterList.push(cookieSaveLaterList[j]);
            }
        }

        Transaction.wrap(function () {
            customer.raw.profile.getCustom().saveLaterList = profileSaveLaterList.toString() ;
        });

        cookieSaveLaterList = [];
        cookieUtils.setSaveLaterList(cookieSaveLaterList);
        return profileSaveLaterList.toString();
    } else {
        return cookieSaveLaterList.toString();
    }
}

// get the html as string for the getSaveLaterList section
function getsaveLaterHtml(req) {
    var HashMap = require("dw/util/HashMap");
    var Template = require("dw/util/Template");
    var URLUtils = require("dw/web/URLUtils");

    var context = new HashMap();
    var addToCartUrl = URLUtils.url("Cart-AddProduct");
    var removeSaveLaterUrl = URLUtils.url("Cart-RemoveSaveLater");
    var saveLaterObjects = getSaveLaterObject(req);
    var object = {
        saveLaterObjects: saveLaterObjects,
        addToCartUrl:addToCartUrl,
        removeSaveLaterUrl:removeSaveLaterUrl
    };

    Object.keys(object).forEach(function (key) {
        context.put(key, object[key]);
    });

    var template = new Template("cart/saveForLater/saveForLater");

    return template.render(context).text;
}

// get the  productt object of the list of products (pid ) in the cookie list
function getSaveLaterObject(req) {
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var Money = require("dw/value/Money");
    var formatMoney = require("dw/util/StringUtils").formatMoney;
    var URLUtils = require("dw/web/URLUtils");
    var urlHelper = require("*/cartridge/scripts/helpers/urlHelpers");
    var urlParams = {};
    var endpoint = "Product-Variation";
    var saveLaterList = typeof(req)== "string" ? req : getSaveLaterList(req)|| [];
    var url ;
    var cookieSaveLaterList = [];

    if (saveLaterList.includes(",")) {
        cookieSaveLaterList = saveLaterList.split(",").reverse();
    } else if (!empty(saveLaterList)) {
        cookieSaveLaterList.push(saveLaterList);
    }

    var saveLaterObject = [];

    if (cookieSaveLaterList!= null) {

        for (let i = 0; i < cookieSaveLaterList.length; i++) {
            var pid = getPidOrQty(cookieSaveLaterList[i]).pid;
            var qty = getPidOrQty(cookieSaveLaterList[i]).qty;
            var baseUrl = URLUtils.url(endpoint, "pid", pid).relative().toString();
            var grossPrice = 0;
            urlParams.quantity = getPidOrQty(cookieSaveLaterList[i]).qty.toString() ;
            url = urlHelper.appendQueryParams(baseUrl, urlParams);
            var params = {pid:pid};
            var product = ProductFactory.get(params);
            product.PDPUrl = URLUtils.url("Product-Show", "pid", pid).toString();

            if (product.price && product.price.sales.value) {
                grossPrice = product.price.sales.value * qty ;
            }

            product.grossPrice = formatMoney(new Money(grossPrice, session.currency.currencyCode));
            saveLaterObject.push({product:product, qty: { value : qty, url : url, selected : true}});
        }

        return saveLaterObject;
    }
}


function getPidOrQty(pidAndObject) {
    var pidAndQty = pidAndObject.split("|");
    var result = {pid : pidAndQty[0],
        qty : parseInt(pidAndQty[1], 10)};

    return result;
}

// delete pid and qty of that product from the list
function deleteProduct(pid, req) {
    var Transaction = require("dw/system/Transaction");
    var customer = req.currentCustomer;
    var cookieSaveLaterList = getSaveLaterList(req)|| [] ;
    var saveLaterList = [];

    if (cookieSaveLaterList.includes(",")) {
        saveLaterList = cookieSaveLaterList.split(",");
    } else {
        saveLaterList.push(cookieSaveLaterList);
    }

    for (let i = 0; i < saveLaterList.length; i++) {
        if (saveLaterList[i].includes(pid)) {
            saveLaterList.splice(i, 1);
        }
    }

    if (customer.raw.externallyAuthenticated) {
        Transaction.wrap(function () {
            customer.raw.profile.getCustom().saveLaterList = saveLaterList.toString() ;
        });
    } else {
        cookieUtils.setSaveLaterList(saveLaterList);
    }

    return saveLaterList.toString();

}

// get the product line items html
function getCartLineItemHtml() {
    var HashMap = require("dw/util/HashMap");
    var Template = require("dw/util/Template");
    var BasketMgr = require("dw/order/BasketMgr");
    var CartModel = require("*/cartridge/models/cart");
    var URLUtils = require("dw/web/URLUtils");

    var currentBasket = BasketMgr.getCurrentBasket();
    var basketModel = new CartModel(currentBasket);

    var context = new HashMap();
    var object = {
        items:basketModel.items,
        actionUrls : {
            updateQuantityUrl : URLUtils.url("Cart-UpdateQuantity").toString(),
            removeProductLineItemUrl : URLUtils.url("Cart-RemoveProductLineItem")
        }
    };

    Object.keys(object).forEach(function (key) {
        context.put(key, object[key]);
    });

    var template = new Template("cart/cartProductLineItems");

    return template.render(context).text;
}

function getCartSummaryHtml(req) {
    var Template = require("dw/util/Template");
    var HashMap = require("dw/util/HashMap");
    var BasketMgr = require("dw/order/BasketMgr");
    var CartModel = require("*/cartridge/models/cart");
    var reportingUrlsHelper = require("*/cartridge/scripts/reportingUrls");
    var URLUtils = require("dw/web/URLUtils");
    var ShippingMgr = require("dw/order/ShippingMgr");

    var currentBasket = BasketMgr.getCurrentBasket();
    var context = new HashMap();
    var object = currentBasket ? new CartModel(currentBasket):{};

    object.reportingURLs = currentBasket ? reportingUrlsHelper.getBasketOpenReportingURLs(currentBasket): null ;
    object.addToCartUrl = URLUtils.url("Cart-AddProduct");
    object.removeSaveLaterUrl = URLUtils.url("Cart-RemoveSaveLater");
    object.saveLaterObjects = getSaveLaterObject(req);

    if (currentBasket) {

        if (currentBasket.adjustedMerchandizeTotalGrossPrice.available) {
            object.merchandizeTotalPrice = parseInt(currentBasket.adjustedMerchandizeTotalGrossPrice.value, 10);
            object.freeShippingAmount = ShippingMgr.getDefaultShippingMethod().custom.freeShippingAmount;
            object.shippingPrice = parseInt(currentBasket.adjustedShippingTotalPrice.value, 10);
        }
    }

    Object.keys(object).forEach(function (key) {
        context.put(key, object[key]);
    });

    var template = new Template("cart/cartSummary");

    return template.render(context).text;
}

function getEmptyCartHtml() {
    var Template = require("dw/util/Template");

    var template = new Template("cart/components/emptyCartMessage");

    return template.render().text;
}

module.exports = {
    getSaveLaterList : getSaveLaterList,
    updateSaveLaterList:updateSaveLaterList,
    getSaveLaterObject : getSaveLaterObject,
    getsaveLaterHtml : getsaveLaterHtml,
    deleteProduct : deleteProduct,
    getCartLineItemHtml:getCartLineItemHtml,
    getCartSummaryHtml:getCartSummaryHtml,
    getEmptyCartHtml:getEmptyCartHtml
};
