var RESTResponseMgr = require("dw/system/RESTResponseMgr");
var CustomerMgr = require("dw/customer/CustomerMgr");

exports.getProfileInfo = function () {
    var Enums = require("*/cartridge/scripts/helpers/enum");

    var oauthProvider = Enums.OAuthProviders.GAP_REG_USER_AUTHENTICATION;  // GapRegUserAuthentication
    var customerId = request.getHttpParameterMap().get("c_externalId").getStringValue();
    
    if (customerId) {
        var authenticatedCustomerProfile = CustomerMgr.getExternallyAuthenticatedCustomerProfile(oauthProvider, customerId);
        if (authenticatedCustomerProfile) {
            var info = {
                externalId: customerId,
                loginId: authenticatedCustomerProfile.credentials.login,
                customerId: authenticatedCustomerProfile.customer.ID,
            };
        } else {
            var info = {
                error: true,
                message: "Customer not found",
                externalId: customerId,
            };
        }

        RESTResponseMgr.createSuccess(info).render();
    } else {
        RESTResponseMgr.createError(
            404,
            "customer-not-found",
            "Customer Unknown",
            "You provided an unknown customer ID.",
        ).render();
    }
};

exports.getProfileInfo.public = true;
