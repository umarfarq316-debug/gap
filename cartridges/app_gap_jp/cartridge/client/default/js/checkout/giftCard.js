"use strict";

module.exports = function () {
    $(document).on('click', '#gift-card-modal-launch-btn', function (e) {
        e.preventDefault();
        $('#checkout-gift-card-modal').modal('show');
    });

    $(document).on("submit", "#gift-card-add-form", function (e) {
        e.preventDefault();
    });

    $(document).on('click', '#giftcard-balance-check-btn', function () {
        var $giftCardForm = $('#gift-card-add-form');
        var $url = $giftCardForm.data('action');
        var $giftCardNumber = $giftCardForm.find('#giftCardNumber').val();
        var $giftCardPin = $giftCardForm.find('#giftCardPin').val();
        var $formData = {
            csrf_token: $("input[name=csrf_token]").val(),
            giftCardNumber: $giftCardNumber,
            giftCardPin: $giftCardPin
        }
        if ($giftCardForm.get(0).checkValidity()) {
            $.spinner().start();
            $.ajax({
                url: $url,
                type: "POST",
                data: $formData,
                dataType: "json",
                success: function (response) {
                    //response expiry date
                    //response balance
                    // response giftcardNumber
                    if(response.success){
                       $(".giftcard-balance-details").removeClass("d-none");
                    }
                },
                complete: function () {
                     $.spinner().stop();
                }
            });
        }
    });

    $(document).on('click', '#giftcard-apply-btn', function () {
        //gift card apply
        var url = $(this).data('url');
        var $giftCardForm = $('#gift-card-add-form');
        var giftCardNumber = $('#giftCardNumber').val();
        var giftCardPin = $('#giftCardPin').val();
        var $formData = {
            csrf_token: $("input[name=csrf_token]").val(),
            giftCardNumber: giftCardNumber,
            giftCardPin: giftCardPin
        }
        if ($giftCardForm.get(0).checkValidity()) {
            $.spinner().start();
            $.ajax({
                url: url,
                type: "POST",
                data: $formData,
                dataType: "html", 
                success: function (response) {
                  //Replace gift card section with returned HTML
                },
                complete: function () {
                     $.spinner().stop();
                }
            });
        }
    });

    $(document).on('click', '.gift-card-remove-button', function () {
        var $appliedGiftCard = $('#applied-gift-cards');
        var $url = $appliedGiftCard.data('action');
        var $giftCardNumber = $(this).closest('.gift-card-details').data('giftcardnumber');
        var $postData = {
            giftCardNumber: $giftCardNumber
        }
        $.spinner().start();
        $.ajax({
            url: $url,
            type: "POST",
            data: $postData,
            dataType: "html",
            success: function (response) {
                $appliedGiftCard.empty().append(response);
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });
    // Gift Card Number (16 digits)
    // Block typing after 16 digits + block space always
    $(document).on("keydown", "#giftCardNumber", function (e) {
        const value = this.value.replace(/\D/g, '');
        const allowedKeys = [
            "Backspace", "Delete", "ArrowLeft", "ArrowRight",
            "Tab", "Home", "End"
        ];
        if (e.ctrlKey || e.metaKey) {
            return;
        }
        if (e.key === " ") {
            e.preventDefault();
            return;
        }
        if (allowedKeys.includes(e.key)) {
            return;
        }
        if (value.length >= 16) {
            e.preventDefault();
        }
    });

    // Clean input (extra safety)
    $(document).on("input", "#giftCardNumber", function () {
        let value = this.value.replace(/\D/g, '');
        this.value = value.substring(0, 16);
    });

    // Gift Card PIN (4 digits)
    // Block typing after 4 digits + block space
    $(document).on("keydown", "#giftCardPin", function (e) {
        const value = this.value.replace(/\D/g, '');
        const allowedKeys = [
            "Backspace", "Delete", "ArrowLeft", "ArrowRight",
            "Tab", "Home", "End"
        ];
        if (e.ctrlKey || e.metaKey) {
            return;
        }
        if (e.key === " ") {
            e.preventDefault();
            return;
        }
        if (allowedKeys.includes(e.key)) {
            return;
        }
        if (value.length >= 4) {
            e.preventDefault();
        }
    });

    // Clean input (numbers only + max 4)
    $(document).on("input", "#giftCardPin", function () {
        let value = this.value.replace(/\D/g, '');
        this.value = value.substring(0, 4);
    });
}