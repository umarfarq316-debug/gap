This cartridge overrides ~cartridge/models/product/productImages.js script and adds Dynamic Imaging Service functionality by
applying the image transformation objects that are defined in BM.

To use it
1. Add plugin_dis to your site cartridge path
2. Make the necessary configurations in BM

This cartridge makes use of the following custom site preferences:

1. Source view type (disSourceViewType) - Use this to define the view type used by DIS to resize the images. It should be the view that contains the images in their highest quality (ex: `hi-res` view type).

2. Config (disConfig) - Use this to define a JSON with the desired mapping for your image transformations.
```
{
    "large": {
        "scaleWidth": 1000,
        "scaleHeight": 1000,
        "scaleMode": "fit"
    },
    "medium": {
        "scaleWidth": 800,
        "scaleHeight": 800,
        "scaleMode": "fit"
    },
    "small": {
        "scaleWidth": 400,
        "scaleHeight": 400,
        "scaleMode": "fit"
    }
}
```
See https://documentation.b2c.commercecloud.salesforce.com/DOC1/topic/com.demandware.dochelp/DWAPI/scriptapi/html/api/class_dw_content_MediaFile.html?cp=0_17_2_5_9 for additional options.

3. Base URL (disBaseURL) - Use this to override from where the images are loaded. This allows you to import a catalog without its images and load them from CI/STG/PRD/etc. Ex: `https://edge.disstg.commercecloud.salesforce.com/dw/image/v2/ZZZZ_001` - will load the images from ZZZZ_001 sandbox.