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
    var LineItemCtnr = require("dw/order/LineItemCtnr");
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");
    var msg;

    if (request.isSCAPI()) {
        try {
            var brandCode = currentBasket.custom.brandCode;
            // Marking the channel type as the Call Center.
            currentBasket.setChannelType(LineItemCtnr.CHANNEL_TYPE_CALLCENTER);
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
                throw new Error(validatedProducts.message);
            }

            var validationOrderStatus = hooksHelper("app.validate.order", "validateOrder", currentBasket, require("*/cartridge/scripts/hooks/validateOrder").validateOrder);
            if (validationOrderStatus.error) {
                throw new Error(validationOrderStatus.message);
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
                 msg = Resource.msg("error.technical", "checkout", null);
                throw new Error(msg);
            }

            if (empty(currentBasket.defaultShipment.shippingAddress) || (("stateCode" in currentBasket.defaultShipment.shippingAddress) && empty(currentBasket.defaultShipment.shippingAddress.stateCode))) {
                msg = Resource.msg("address.service.invalid.address.error", "address", null)
                throw new Error(msg);
            }
            return new Status(Status.OK);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.beforePOST: ' + error.message);
            return new Status(Status.ERROR, null, error.message);
        }
    }
}

// dw.ocapi.shop.order.afterPOST
exports.afterPOST = function (order) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var customerNotifications = require("*/cartridge/scripts/helpers/customerNotificationPlatform");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var OrderMgr = require("dw/order/OrderMgr");
    var Order = require("dw/order/Order");
    if (request.isSCAPI()) {
        try {
            var agentId = request.getHttpParameterMap().get("c_agentId").getStringValue();
            if (!agentId || !agentId.trim()) {
                return new Status(
                    Status.ERROR,
                    "MISSING_AGENT_ID",
                    "c_agentId is required for OOBO order creation"
                );
            }
            order.custom.ooboAgentId = agentId.trim();
            var handlePaymentResult;
            handlePaymentResult = COHelpers.handleOOBOPayments(order, order.orderNo);
            if (!handlePaymentResult.error) {
                var placeOrderStatus = OrderMgr.placeOrder(order);
                if (placeOrderStatus === Status.ERROR) {
                    OrderMgr.failOrder(order, true);
                    throw new Error("Place Order failed");
                }
                order.setConfirmationStatus(Order.CONFIRMATION_STATUS_CONFIRMED);
                order.setExportStatus(Order.EXPORT_STATUS_READY);

                try {
                    // triggers order confirmation Email 
                    customerNotifications.sendOrderConfirmationEmail(order);
                } catch (emailErr) {
                    // Do not throw error - email failure should not fail order submission
                    Logger.error("Order {0}: Confirmation email failed: {1}", order.orderNo, emailErr.message);
                }
                return new Status(Status.OK);
            } else {
                // If order status is failed, no need to rollback whole transaction
                if (!(order && order.status.value == Order.ORDER_STATUS_FAILED)) {
                    throw new Error("Payment Auth validations failed");
                }
            }
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.afterPOST: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}