$(document).ready(function () {
    $('.shipping-form').on('submit', function (e) {
        e.preventDefault();
        var formSelector = ".shipping-form";
        var form = $(formSelector);
        var shippingFormData = form.serialize();
        $.ajax({
            url: $('.shipping-form').attr('action'),
            method: "POST",
            data: shippingFormData,
            success: function (response) {
                renderFormData(response.yamatoReturnData);
                $.spinner().stop();
                $('.containerYomotoConfirm').removeClass('d-none');
                $('.containerYomotoForm').addClass('d-none');
            },
            error: function () {
                $.spinner().stop();
            },
        });
    });

    document.querySelector('.yamato-confirm-order').addEventListener('click', function (e) {
        e.preventDefault(); // prevent form submission
    
        const selectedMethod = document.querySelector('input[name="returnMethod"]:checked');
    
        if (selectedMethod) {
            const value = selectedMethod.value;
            console.log("Selected return method:", value);

            $.ajax({
                url: $(".yamato-confirm-order").data("action"),
                method: "POST",
                data: {selectedMethod: value},
                success: function (response) {
                    $.spinner().stop();
                    $('.containerYomotoConfirm').addClass('d-none');
                    $('#qrCodeImg').attr('src', response.qrCodeUrl);
                    $('#trackingNum').text(response.trackingNumber);
                    $('#selectedReturnMethod').text(value);
                    $('.yomotoCompleteContainer').removeClass('d-none');
                },
                error: function () {
                    $.spinner().stop();
                },
            });
        } else {
            alert("Please select a return method.");
        }
    });

    function renderFormData(response) {
        const formData = response;
    
        var ul = document.createElement('ul');
        const fields = [
            { label: formData.orderNumber.label, value: formData.orderNumber.htmlValue },
            { label: formData.email.label, value: formData.email.htmlValue },
            { label: formData.fullname.label, value: formData.fullname.htmlValue },
            { label: formData.fullnamekatakana.label, value: formData.fullnamekatakana.htmlValue },
            { label: formData.phone.label, value: formData.phone.htmlValue }
        ];
    
        fields.forEach(field => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${field.label}:</strong> ${field.value}`;
            ul.appendChild(li);
        });
    
        // Render to the target container
        const container = document.getElementById('formDataContainer');
        container.innerHTML = ''; // Clear previous content if needed
        container.appendChild(ul);
    }
});
