"use strict";

var MessageDigest = require("dw/crypto/MessageDigest");
var Bytes = require("dw/util/Bytes");
var Encoding = require("dw/crypto/Encoding");

/**
* Function to compare if basket info was changed
 * Saving cartState String on session as hash
 * @param {dw/order/Basket} current basket
 * @returns {Boolean} true - if basket changed, false - if not
 */
function hasBasketChanged(basket) {
    var cartStateString = "";
    var productLineItems = basket.getAllProductLineItems().iterator();

    // Iterate all current basket line items to form cartStateString
    while (productLineItems.hasNext()) {
        var productLineItem = productLineItems.next();

        cartStateString +=
            productLineItem.UUID + ";" + productLineItem.productID + ";" + productLineItem.quantityValue + ";" + productLineItem.adjustedPrice + "|";
    }

    // Check if valid shipping address, if yes, update cartStateString for address changes
    if (basket.defaultShipment.shippingAddress) {
        cartStateString +=
            basket.defaultShipment.shippingAddress.stateCode +
            "|" +
            basket.defaultShipment.shippingAddress.city.toLowerCase() +
            "|" +
            basket.defaultShipment.shippingAddress.countryCode +
            "|" +
            basket.defaultShipment.shippingAddress.postalCode +
            "|" +
            basket.defaultShipment.shippingMethodID;
    }

    var digester = new MessageDigest(MessageDigest.DIGEST_SHA_256);
    var basketHash = Encoding.toBase64(digester.digestBytes(new Bytes(cartStateString, "UTF-8")));

    if (session.privacy.basketHash && basketHash === session.privacy.basketHash) {
        return false;
    }

    // Save basket hash on session
    session.privacy.basketHash = basketHash;

    return true;
}

module.exports = {
    hasBasketChanged: hasBasketChanged,
};
