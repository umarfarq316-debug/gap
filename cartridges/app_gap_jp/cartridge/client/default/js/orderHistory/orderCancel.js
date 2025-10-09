"use strict";

module.exports = function () {

    $(document).ready(function () {
        function validateCancelForm() {
            let isValid = true;
            $(".cancel-error").remove();
    
            let isFullCancel = $(".fullCancel-checkbox").is(":checked");
            let checkedItems = $(".cancel-checkbox:checked");
    
             
            if (!isFullCancel && checkedItems.length === 0) {
                $(".card-section.cancel").append(
                    `<div class="cancel-error full-error text-danger">商品と理由を選択して下さい。</div>`
                );
                isValid = false;
            }
    
             
            checkedItems.each(function () {
                let dropdown = $(this)
                    .closest(".line-items")
                    .find(".cancel-reason-dropdown");
    
                if (dropdown.val() === "") {
                    dropdown.after(
                        `<div class="cancel-error text-danger line-item-error">理由を選択して下さい。</div>`
                    );
                    dropdown.addClass("invalid");
                    isValid = false;
                }
            });
    
             
            if (isFullCancel) {
                $(".cancel-reason-dropdown").each(function () {
                    if ($(this).val() === "") {
                        $(this).after(
                            `<div class="cancel-error text-danger line-item-error">理由を選択して下さい。</div>`
                        );
                        $(this).addClass("invalid");
                        isValid = false;
                    }
                });
            }
    
            return isValid;
        }
    
        // button click
        $("#toggleCancelModeBtn").on("click", function (e) {
            e.preventDefault();
    
            if (validateCancelForm()) { 
                $("#confirmationCancelModal").modal("show");
            }
        });
    

        // full cancel logic
        $(".fullCancel-checkbox").on("change", function () {
            if ($(this).is(":checked")) {
                $(".cancel-checkbox").prop("checked", false).prop("disabled", true);
            } else {
                $(".cancel-checkbox").prop("disabled", false);
            }
        });


        // final cancel button  click in pop up
        $(".final-cancel-button").on("click", function (e) {
            e.preventDefault();
        
            let selectedItems = []; 
            $(".cancel-error").remove();
        
            if ($(".fullCancel-checkbox").is(":checked")) {
                $(".package").each(function () {
                    const checkbox = $(this).find(".cancel-checkbox");
                    const dropdown = $(this).find(".cancel-reason-dropdown");
        
                    selectedItems.push({
                        line_number: checkbox.val(),
                        quantity: checkbox.data("quantity"),
                        cancel_reason: dropdown.val()
                    });
                });
            } else {
                $(".cancel-checkbox:checked").each(function () {
                    const dropdown = $(this)
                        .closest(".line-items")
                        .find(".cancel-reason-dropdown");
        
                    selectedItems.push({
                        line_number: $(this).val(),
                        quantity: $(this).data("quantity"),
                        cancel_reason: dropdown.val()
                    });
                });
            }
        
            // Validation checks
            if (selectedItems.length === 0) {
                console.log("キャンセル対象の商品を選択してください。");
                return;
            }
            
            var cancelUrl = $(this).data("action");
        
            $.ajax({
                url: cancelUrl,
                type: "GET",
                data: {
                    orderNo: $(this).data("order-no"),
                    line_items: JSON.stringify(selectedItems),
                    release_id: ""  
                },
                success: function (data) {
                    if (!data.success) {
                        localStorage.setItem("showErrorPopup", "1");
                        window.location.href = data.redirectUrl;
                    } else {
                        localStorage.setItem("showCancelPopup", "1");
                        window.location.href = data.redirectUrl;
                    }
                },
                error: function (error) {
                    localStorage.setItem("showErrorPopup", "1");
                    window.location.href = data.redirectUrl;
                }
            });
        });
        
    });
};
