# Job components

The cartridge provides code base for the most common job components:
- upload/download to/from SFTP using the credentials or a certificate for authentication
- zip/unzip files
- encrypt/decrypt non-binary files using algorithm from the job component settings
- export system object types to CSV - Orders, Products, Profiles
- Google merchant feed
- files and folders cleanup

## Components description

### custom.StartupKit.EncryptFiles
Encrypts non-binary files

- SourceFolder - a folder related to IMPEX/src/ with the files required to be encrypted
- TargetFolder - a target folder related to IMPEX/src/, the encrypted files will be placed here
- FilePattern - the patter for the files to include, default ".*"
- hasKey - the encryption hash key value
- saltOrIV - the encryption salt value
- transformation - algorithm transformation, default "AES/CBC/PKCS5Padding"
- afterProcessAction - the action once files were processed, possible options - delete, keep, archive
- archiveFolder - the folder where the archived files will be stored

### custom.StartupKit.DecryptFiles
Used to decrypt files in the folder

- SourceFolder - a folder related to IMPEX/src/ with the files required to be decrypted
- TargetFolder - a target folder related to IMPEX/src/, the decrypted files will be placed here
- FilePattern - the patter for the files to include, default ".*"
- hasKey - the encryption hash key value, same value that was used for encryption
- saltOrIV - the encryption salt value, same value that was used for encryption
- transformation - algorithm transformation, default "AES/CBC/PKCS5Padding", same value that was used for encryption
- afterProcessAction - the action once files were processed, possible options - delete, keep, archive
- archiveFolder - the folder where the archived files will be stored

### custom.StartupKit.ZipFiles
Zip files or directories locally

- SourceFolder - a folder related to IMPEX/src/ with the files required to be archived
- TargetFolder - a target folder related to IMPEX/src/, a zip file will be placed here
- FilePattern - the patter for the files to include, default ".*"
- ArchiveName - the name of zip file, default "archive.zip"
- RemoveFilesFromSourceFolder - a flag that indicates that the source files should be deleted after processed
- RemoveSourceFolderAfterCompletion - a flag that indicates that the source directory should be deleted after processed
- NoFileFoundStatus - the status for the case when the source files are not found, options - ok, error
- IsDisabled - disables the component

### custom.StartupKit.UnzipFiles
Unzip files or directories locally

- SourceFolder - a folder related to IMPEX/src/ with the files required to be unzipped
- TargetFolder - a target folder related to IMPEX/src/, the unzipped files will be placed here
- FilePattern - the patter for the files to unzip, default ".*\\.zip"
- RemoveArchivesAfterCompletion - a flag that indicates that the source zip files should be deleted after processed
- UseArchiveNameAsFolder - If set to true, the archive name will be appended to the TargetFolder parameter and the files in the archive will be uncompressed in there
- NoFileFoundStatus - the status for the case when the source files are not found, options - ok, error
- IsDisabled - disables the component

### custom.StartupKit.FtpDownload
Download files from an (S)FTP server

- ServiceID - related SFTP service ID
- KeyAlias - a private key alias for the certificate stored in BM keystore. Used only in case if the certificate is available. The certificate should be a valid and approved certificates. If no key provided the related server credentials will be used instead
- FilePattern - the patter for the files to unzip, default ".*"
- SourceFolder - a remote folder with the files required to be transferred
- TargetFolder - Local folder related to IMPEX/src/ where the transferred files will be stored
- Recursive - a flag that indicates whether the subfolder should be included
- DeleteRemoteFiles - a flag that indicates if the remote field should be deleted after transferred
- NoFileFoundStatus - the status for the case when the source files are not found, options - ok, error
- IsDisabled - disables the component

### custom.StartupKit.FtpUpload
Upload files from an (S)FTP server

- ServiceID - related SFTP service ID
- KeyAlias - a private key alias for the certificate stored in BM keystore. Used only in case if the certificate is available. The certificate should be a valid and approved certificates. If no key provided the related server credentials will be used instead
- FilePattern - the patter for the files to unzip, default ".*"
- SourceFolder - local folder relative to IMPEX/src/ with the files required to be transferred
- TargetFolder - a remote folder where the transferred files will be uploaded
- Recursive - a flag that indicates whether the subfolder should be included
- DeleteRemoteFiles - a flag that indicates if the remote field should be deleted after transferred
- NoFileFoundStatus - the status for the case when the source files are not found, options - ok, error
- IsDisabled - disables the component

### custom.StartupKit.ExportProfilesToCSV
Export profiles data into CSV file/s

- FromDate - the main creation date for the profiles to include
- UntilDate - max creation date for the profiles to include
- customQuery - custom query to search the profiles
- orderBy - an attribute to sort the results by
- fileName - the pattern for the CSV file names to store. The pattern recognizes the 'brand', 'date', 'time'. The `batch` is the batch number in case if the export contains multiple files. Default:  {{brand}}_profiles_{{date}}_{{time}}_{{batch}}.csv
- TargetFolder - Local folder related to IMPEX/src/ where the CSV files will be stored
- BatchSize - number of records per CSV file
- FieldsToExport - the Profile system object attributes to include in the CSV, the values should be separated by comma
- IsDisabled - disables the component

### custom.StartupKit.ExportOrdersToCSV
Export orders data into CSV file/s

- FromDate - the main creation date for the Orders to include
- UntilDate - max creation date for the Orders to include
- customQuery - custom query to search the Orders
- fileName - the pattern for the CSV file names to store. The pattern recognizes the 'brand', 'date', 'time'. The `batch` is the batch number in case if the export contains multiple files. Default:  {{brand}}_orders_{{date}}_{{time}}_{{batch}}.csv
- TargetFolder - Local folder related to IMPEX/src/ where the CSV files will be stored
- BatchSize - number of records per CSV file
- FieldsToExport - the Order system object attributes to include in the CSV, the values should be separated by comma
- IsDisabled - disables the component

### custom.StartupKit.ExportProductsToCSV
Export Catalog products into CSV file/s

- fileName - the pattern for the CSV file names to store. The pattern recognizes the 'brand', 'date', 'time'. The `batch` is the batch number in case if the export contains multiple files. Default:  {{brand}}_products_{{date}}_{{time}}_{{batch}}.csv
- TargetFolder - Local folder related to IMPEX/src/ where the CSV files will be stored
- BatchSize - number of records per CSV file
- FieldsToExport - the Order system object attributes to include in the CSV, the values should be separated by comma
- IsDisabled - disables the component
- ExportMode - defines whether the all catalogs assigned to the site will be exported or a certain catalog only
- CatalogID - catalog ID to export (if the 'ExportMode' option provided as 'Catalog')

### custom.StartupKit.CleanUpFiles
Delete obsolete files and folders recursively

- FilePattern - the patter for the files to delete
- WorkingFolder - folder related to IMPEX/src/ to delete the files from
- ProcessFilesInSubfolders - flag that defines whether the subfolder should be processed recursively
- NoFileFoundStatus - the status for the case when the source files are not found, options - ok, error
- IsDisabled - disables the component
- DaysToKeep - define the max age of the files to keep. The files older than this value will be deleted. The value is related to the current date.

### custom.StartupKit.GoogleMerchantFeeds
Generate XML files for site locales with product data for Google Merchant

- FolderName - name of the local folder in which the generated XML files will be created, relatively to IMPEX/src/ (default value: googleMerchantFeed)
- FileName - name of the generated XML file, relatively to IMPEX/src/FolderName (default value: google_merchant_feed_{0}, where {0} will be formatted using site locales in codebase)
- SiteHostName - site host name
