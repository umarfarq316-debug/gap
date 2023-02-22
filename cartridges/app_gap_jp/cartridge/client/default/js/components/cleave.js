"use strict";

var Cleave = require("cleave.js").default;

var creditCardTypes = {
    visa: "Visa",
    mastercard: "Master",
    jcb: "JCB",
    amex: "Amex",
    diners: "Diners",
    discover: "Discover",
    unknown: "Unknown"
};

module.exports = {
    handleCreditCardNumber: function (cardFieldSelector, cardTypeSelector) {
        var cleave = new Cleave(cardFieldSelector, {
            creditCard: true,
            onCreditCardTypeChanged: function (type) {
                var cardType = creditCardTypes[Object.keys(creditCardTypes).indexOf(type) > -1
                    ? type
                    : "unknown"];
                $(cardTypeSelector).val(cardType);
                $(".card-number-wrapper").attr("data-type", type);
                if (type === "visa" || type === "mastercard" || type === "discover" || type === "diners" || type === "jcb") {
                    $("#securityCode").attr("maxlength", 3);
                } else {
                    $("#securityCode").attr("maxlength", 4);
                }
            }
        });

        $(cardFieldSelector).data("cleave", cleave);
    },

    getCreditCardType: function (cardNumber) {
        if (!cardNumber) {
            return null;
        }

        var info = Cleave.CreditCardDetector.getInfo(cardNumber);

        return creditCardTypes[info.type] ? creditCardTypes[info.type] : "unknown";
    },

    serializeData: function (form) {
        var serializedArray = form.serializeArray();

        serializedArray.forEach(function (item) {
            if (item.name.indexOf("cardNumber") > -1) {
                item.value = $("#cardNumber").data("cleave").getRawValue(); // eslint-disable-line
            }
        });

        return $.param(serializedArray);
    }
};
