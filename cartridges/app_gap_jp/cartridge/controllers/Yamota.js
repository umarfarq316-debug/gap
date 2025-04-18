'use strict';

var server = require('server');
var URLUtils = require('dw/web/URLUtils');
var currentYamotoStage;

server.get('Show', function (req, res, next) {
    var yamatoReturnForm = server.forms.getForm("return");
    yamatoReturnForm.clear();
    if (currentYamotoStage = "startReturn") {
        currentYamotoStage = "startConfirm";
    }
    
    res.render('yamato/yamatoReturnForm', {
        yamatoReturnForm: yamatoReturnForm    
    });
    next();
});

server.post('YamotaConfirm', function (req, res, next) {
    var yamatoReturnForm = server.forms.getForm("return");
    if (currentYamotoStage = "startConfirm") {
        currentYamotoStage = "returnSubmitted";
    }
    currentYamotoStage = "startConfirm";
    res.json({
        yamatoReturnData: yamatoReturnForm.yamatoReturn
    });
    return next();
});

server.post('YamotaComplete', function (req, res, next) {
    currentYamotoStage = "returnSubmitted";
    var formData = req.form.selectedMethod; 

    var yamatoResponse = {
        status: 'success',
        qrCodeUrl: 'https://yamato-qr.com/qrcode/ABC123XYZ.png',
        trackingNumber: '987654321'
    };

    if (yamatoResponse.status === 'success') {
        res.json({
            stage: 'yomotoComplete',
            qrCodeUrl: yamatoResponse.qrCodeUrl,
            trackingNumber: yamatoResponse.trackingNumber,
            returnMethod: formData
        });
    } else {
        res.json({
            stage: 'yomotoError',
            errorMessage: yamatoResponse.message || 'Something went wrong. Please try again.'
        });
    }
    return next();
});

 module.exports = server.exports();
