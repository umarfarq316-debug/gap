var RESTResponseMgr = require("dw/system/RESTResponseMgr");
var CustomerMgr = require("dw/customer/CustomerMgr");

exports.getProfileInfo = function () {

  var customerId = request.getHttpParameterMap().get("c_externalId").getStringValue();
  if (customerId) {
    var authenticatedCustomerProfile = CustomerMgr.getExternallyAuthenticatedCustomerProfile("GapRegUserAuthentication", customerId);
    if (authenticatedCustomerProfile) {
      var info = {
        externalId: customerId,
        loginId: authenticatedCustomerProfile.credentials.login,
        customerId: authenticatedCustomerProfile.customer.ID,
        email: authenticatedCustomerProfile.email,
        customerNumber: authenticatedCustomerProfile.customerNo,
        firstName: authenticatedCustomerProfile.firstName,
        lastName: authenticatedCustomerProfile.lastName
      };
    } else {
      var info = {
        error: true,
        message: "Customer not found",
        externalId: customerId
      };
    }


    RESTResponseMgr.createSuccess(info).render();
  } else {
    RESTResponseMgr
      .createError(404, "customer-not-found", "Customer Unknown", "You provided an unknown customer ID.")
      .render();

  }

};

exports.getProfileInfo.public = true;