/**
 * Function to return all nav menu categories in ocapi response
 * @param {dw.catalog.Category} sfccCategory the dw category whose id was sent in the request
 * @param {Object} resJson response JSON of this OCAPI request
 * @returns {dw.system.Status} STATUS usually we return status as OK to complete hook execution
*/
function modifyGETResponse(sfccCategory, resJson) {
    /** Below code perform a series of checks for each category.*/
    var ProductSearchModel = require("dw/catalog/ProductSearchModel");
    var Status = require("dw/system/Status");
    for (let i = 0; i < resJson.categories.length; i++) {
        var apiProductSearch = new ProductSearchModel();
        var category = resJson.categories[i];     
        apiProductSearch.setCategoryID(category.id);
        apiProductSearch.setOrderableProductsOnly(true);
        apiProductSearch.search();
        var productCount = apiProductSearch.count;
        if (productCount == 0) {
            category.c_showInMenu = false;
        }       
    }

    return new Status(Status.OK);
}

module.exports = {
    modifyGETResponse : modifyGETResponse
};
