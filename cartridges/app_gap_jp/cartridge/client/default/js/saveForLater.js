"use strict";

window.onload = function () {
    var url = $(".RemoveAllProductLineItemUrl").val();
    var isLineItemAvailable = $(".isLineItemAvailable").val();
    var isAllSaveLater = $(".isAllSaveLater").val();
    
    if (isLineItemAvailable.toLowerCase() == "true" && isAllSaveLater.toLowerCase() == "true") {
        $(".btn-cart-save-all-for-later").on("click", function (event) {
            event.preventDefault();
        }).trigger("click", { url: url });
    }
};
