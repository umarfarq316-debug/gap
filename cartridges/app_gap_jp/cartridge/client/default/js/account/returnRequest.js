"use strict";

$(document).ready(function () {
    $('form.return-form').on('submit', function (e) {
        e.preventDefault();

        var $form = $(this);
        var actionUrl = $form.attr('action');

        var selectedVendor = $form.find('input[name="vendor"]:checked').val();
        var redirectUrl = $form.find('input[name="redirect_url"]').val();

        if (!selectedVendor) {
            return;
        }

        var $btn = $form.find('.return-process-btn');
        $btn.prop('disabled', true);

        $.ajax({
            url: actionUrl,
            type: 'POST',
            data: $form.serialize(),
            success: function (response) {
                if (response.success) {
                    if (response.redirectUrl) {
                        window.location.href = response.redirectUrl;
                    } else {
                        console.log(response);
                    }
                }
            },
            error: function (xhr) {
                console.error('AJAX Error:', xhr);
            },
            complete: function () {
                $btn.prop('disabled', false);
            }
        });
    });
});