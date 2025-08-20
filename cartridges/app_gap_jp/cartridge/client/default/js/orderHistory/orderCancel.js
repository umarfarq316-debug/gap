"use strict";

module.exports = function () {
    $(document).ready(function () {
        $('#toggleCancelModeBtn').on('click', function (e) {
            e.preventDefault();
            const selectedItems = [];
            
            $('.cancel-checkbox:checked').each(function () {
                selectedItems.push({
                    line_number: $(this).val(),
                    quantity: $(this).data('quantity'),
                    cancel_reason: 'Customer requested cancel'
                });
            });

            if (selectedItems.length === 0) {
                alert('Please select at least one item to cancel.');
                return;
            }

            var cancelUrl = $(this).data('action');

            $.ajax({
                url: cancelUrl,
                type: 'POST',
                data: {
                    orderNo: $(this).data('order-no'),
                    line_items: JSON.stringify(selectedItems)
                },
                success: function (response) {
                    window.location.href = response.redirectUrl;
                },
                error: function (xhr) {
                    alert('Failed to cancel order. Please try again.');
                }
            });
        });
    });
}
