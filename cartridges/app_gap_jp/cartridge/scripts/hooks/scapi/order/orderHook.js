var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");
var Enums = require("*/cartridge/scripts/helpers/enum");


// dw.ocapi.shop.order.modifyPOSTResponse
exports.modifyPOSTResponse = function(order, orderResponse){
     if (request.isSCAPI()) {
        try {
            var pli = orderResponse.productItems ? orderResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.order.beforePOST
exports.beforePOST = function (currentBasket) {
    var Resource = require("dw/web/Resource");
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");
    var msg;
    var cartValidationMessage = 'Cart validation failed. Please review your cart before placing the order.';

    if (request.isSCAPI()) {
        try {
            var brandCode = currentBasket.custom.brandCode;
            // Marking the channel type as the Call Center.
            currentBasket.setChannelType(2);
            // Update Basket level default brand attribute if its not available
            if (!brandCode || typeof brandCode !== 'string' || !brandCode.trim()) {
                currentBasket.custom.brandCode = Enums.Brand.BRAND_CODE_DEFAULT;
                brandCode = currentBasket.custom.brandCode;
            }

            // Only execute fallback if basket email is not available
            if (!currentBasket.getCustomerEmail() || currentBasket.getCustomerEmail() === "undefined") {
                if (currentBasket.customer && currentBasket.customer.profile && currentBasket.customer.profile.email
                    && currentBasket.customer.profile.email !== "undefined") {
                    currentBasket.setCustomerEmail(currentBasket.customer.profile.email);
                } else {
                    throw new Error("Email should not be empty in Basket");
                }
            }

            currentBasket.custom.applePayOrder = "no";
            var validatedProducts = validationHelpers.validateProducts(currentBasket);
            if (validatedProducts.error) {
                throw new Error(cartValidationMessage);
            }

            var validationOrderStatus = hooksHelper("app.validate.order", "validateOrder", currentBasket, require("*/cartridge/scripts/hooks/validateOrder").validateOrder);
            if (validationOrderStatus.error) {
                throw new Error(cartValidationMessage);
            }

            // Check to make sure there is a shipping address
            if (currentBasket.defaultShipment.shippingAddress === null) {
                msg = Resource.msg("error.no.shipping.address", "checkout", null);
                throw new Error(msg);
            }

            // Check to make sure billing address exists
            if (!currentBasket.billingAddress) {
                msg = Resource.msg("error.no.billing.address", "checkout", null);
                throw new Error(msg);
            }

            // Calculate the basket
            basketCalculationHelpers.calculateTotals(currentBasket);

            var validPayment = COHelpers.validateOOBOPayment(currentBasket);
            if (validPayment.error) {
                msg = Resource.msg("error.payment.not.valid", "checkout", null);
                throw new Error(msg);
            }

            // Re-calculate the payments.
            var calculatedPaymentTransactionTotal = COHelpers.calculatePaymentTransaction(currentBasket);
            if (calculatedPaymentTransactionTotal.error) {
                 msg = (brandCode === 'BR')
                    ? Resource.msg("error.technical.br", "checkout", null)
                    : Resource.msg("error.technical", "checkout", null);

                throw new Error(msg);
            }

            if (empty(currentBasket.defaultShipment.shippingAddress) || (("stateCode" in currentBasket.defaultShipment.shippingAddress) && empty(currentBasket.defaultShipment.shippingAddress.stateCode))) {
                msg = Resource.msg("address.service.invalid.address.error", "address", null)
                throw new Error(msg);
            }

        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.beforePOST: ' + error.message);
            return new Status(Status.ERROR, null, error.message);
        }
    }
}

// dw.ocapi.shop.order.afterPOST
exports.afterPOST = function (order) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var OrderMgr = require("dw/order/OrderMgr");
    var Order = require("dw/order/Order");
    if (request.isSCAPI()) {
        try {
            var handlePaymentResult;
            handlePaymentResult = COHelpers.handleOOBOPayments(order, order.orderNo);
            if (!handlePaymentResult.error) {
                var placeOrderStatus = OrderMgr.placeOrder(order);
                if (placeOrderStatus) {
                    order.setConfirmationStatus(Order.CONFIRMATION_STATUS_CONFIRMED);
                    order.setExportStatus(Order.EXPORT_STATUS_READY);
                }

                // Checks the below conditions and triggers order confirmation Email if all conditions are met
                // 1. preference orderConfirmationNotificationsEnabled is set to true
                // 2. Customer Email is present
                // 3. Order is exported to OMS
                if (preferences.getValue("orderConfirmationNotificationsEnabled")
                    && order.getCustomerEmail() && order.getExportStatus().value === Order.EXPORT_STATUS_EXPORTED) {
                    COHelpers.sendConfirmationEmail(order);
                }
                // CRM coupon redemption
                if (preferences.getBrandValueFromJson("isCRMEnabled")) {
                    COHelpers.redeemAppliedCoupons(order);
                }
            } else {
                // If order status is failed, no need to rollback whole transaction
                if (!(order && order.status.value == 8)) {
                    throw new Error("Payment Auth validations failed");
                }
            }   
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.afterPOST: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}