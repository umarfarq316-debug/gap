"use strict";

window.onload = function () {
    var url = $(".RemoveAllAnonymousLineItem").val();
    var isLineItemAvailable = $(".isLineItemAvailable").val();
    var isAllSaveLater = $(".isAllSaveLater").val();
    
    if ((isLineItemAvailable && isLineItemAvailable.toLowerCase() == "false") && (isAllSaveLater && isAllSaveLater.toLowerCase() == "true")) {
        $(".btn-cart-save-all-for-later").on("click", function (event) {
            event.preventDefault();
        }).trigger("click", { url: url});
    }
};
