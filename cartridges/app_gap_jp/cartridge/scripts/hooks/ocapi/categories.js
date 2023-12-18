var Status = require("dw/system/Status");
var ProductSearchModel = require("dw/catalog/ProductSearchModel");


function setCategoryShowInMenu(category) {
    var apiProductSearch = new ProductSearchModel();     
    apiProductSearch.setCategoryID(category.id);
    apiProductSearch.setOrderableProductsOnly(true);
    apiProductSearch.search();
    var productCount = apiProductSearch.count;
    if (productCount === 0) {
        category.c_showInMenu = false;
    }

    if (!empty(category.categories) && category.categories.length > 0) {
        updateCategory(category.categories);
    }
}

function updateCategory(categories) {
    for (let i = 0; i < categories.length; i++) {
        setCategoryShowInMenu(categories[i]);
    }
}

function modifyGETResponse(sfccCategory, resJson) {
    if (resJson.categories.length > 0) {
        updateCategory(resJson.categories);
    }

    return new Status(Status.OK);
}

module.exports = {
    modifyGETResponse : modifyGETResponse
};
