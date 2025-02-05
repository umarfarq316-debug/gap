/**
 * appends params to a url
 * @param {string} url - Original url
 * @param {Object} params - Parameters to append
 * @returns {string} result url with appended parameters
 */
function appendToUrl(url, params) {
    var newUrl = url;

    newUrl += (newUrl.indexOf("?") !== -1 ? "&" : "?") + Object.keys(params).map(function (key) {
        return key + "=" + encodeURIComponent(params[key]);
    }).join("&");

    return newUrl;
}

var blackboxValue = $('#blackboxdeviceid').val();
var url = $("#blackBoxUrl").val();

var urlParams = {
    blackboxdeviceid: JSON.stringify(blackboxValue)
};

url = appendToUrl(url, urlParams);
if (blackboxValue) {
    $.ajax({
        url: url,
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ blackboxdeviceid: blackboxValue }),
        success: function (response) {
            console.log('Response from server:', response);
        },
        error: function (error) {
            console.error('Error:', error);
        }
    });
} else {
    console.error('blackboxdeviceid value not found');
}
