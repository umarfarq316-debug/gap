# SFRA Startup Kit

## Project Structure
-   /cartridges - Cartridges used in your project (Used by https://plugins.jenkins.io/osf-builder-suite-for-sfcc-deploy to deploy them)
-   /metadata - Metadata used in your project (Used by https://plugins.jenkins.io/osf-builder-suite-for-sfcc-data-import to deploy it)
-   /xsds - XSD files used to lint the metadata files (make sure to keep them updated based on the version that you want your metadata to be compatible with - https://documentation.b2c.commercecloud.salesforce.com/DOC1/topic/com.demandware.dochelp/DWAPI/xsd/Schemas.html)

## Requirements
Node.js `^16` and NPM `^8`. To install and manage Node.js and NPM see https://volta.sh/. Once you install Volta the right Node.js and NPM versions should install automatically for you as soon as you enter the current project directory with your shell/CMD. This happens because Volta is a wrapper around Node.js and NPM that makes sure that the right versions are installed for you by using the Node.js and NPM version specified in the `package.json` file (the `"volta"` section at the bottom).

If for some reason the right versions of Node.js and NPM are not setup automatically for you then please run `volta install node@16` and `volta install npm@8` to install the latest stable version of `Node.js 16.x` and `NPM 8.x`.

## Getting Started
- Clone this repository
- Run `npm install` to install all of the required dependencies
- Run `npm run lint:js` to run the JS linter
- Run `npm run lint:isml` to run the ISML linter
- Run `npm run lint:scss` to run the SCSS linter
- Run `npm run dev` to start the development build, that will also watch for file changes

ℹ️ When code is deployed on CI instance run `npm ci` (instead of `npm install`) to install the dependencies and `npm run ci` to build them.

ℹ️ When code is deployed on PROD instance run `npm ci` (instead of `npm install`) to install the dependencies and `npm run prod` to build them.

⚠️ By default only `app_storefront_base` cartridge is compiled. If you want to add additional cartridges to the compilation process edit `package.json` file and add them into the `cartridges` array.

⚠️ By default we have setup some aliases for Javascript and CSS compilation. You can see them under `aliasJS` and `aliasCSS` inside package.json file. If you need to add additional aliases you can do it there, just follow the example of the aliases that are already present there. For more info see https://webpack.js.org/configuration/resolve/#resolvealias

⚠️ Currently when compiling the SCSS files you will see lots of deprecation warnings. These errors are coming from SFRA and we can't fix them so we don't deviate from SFRA default code.
However you can fix them locally in your project if you want. See https://sass-lang.com/documentation/breaking-changes/slash-div for more info and for an automated migration script.

For linter issues that can be fixed automatically, the following commands can be typed:
- `npm run fix:scss`
- `npm run fix:isml`
- `npm run fix:js`

## Copy fonts and flag icons
Run `npm run copy:fonts` to copy the fonts and flag icons used by default SFRA into app_storefront_base. You usually have to do this only once, if you need it.

## Generate metadata
Run `npm run generate:metadata` and answers the questions you are prompted with to generate the metadata based on your custom requirements. You usually have to do this only once on your initial project setup. After that you can commit and start using yor custom metadata.

## Recommended tools
Visual Studio Code is recommended to be used along with the following plugins:

1. [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) - To help you easily format and prettify your code
2. [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) - To lint JS
3. [Stylelint](https://marketplace.visualstudio.com/items?itemName=stylelint.vscode-stylelint) - To lint CSS/SCSS/Less
4. [ISML Linter](https://marketplace.visualstudio.com/items?itemName=fabiowquixada.vscode-isml-linter) - To lint ISML files
5. [SonarLint](https://marketplace.visualstudio.com/items?itemName=SonarSource.sonarlint-vscode) - To help you detect and fix quality issues as you write code. Like a spell checker, SonarLint squiggles flaws so they can be fixed before committing code.
6. [Document This](https://marketplace.visualstudio.com/items?itemName=oouo-diogo-perdigao.docthis) - To help you with writing JSDoc for your code
    - CMD + Shift + P -> Format Document
    - Select the text you want to Prettify and CMD + Shift + P -> Format Selection
7. [Path Intellisense](https://marketplace.visualstudio.com/items?itemName=christian-kohler.path-intellisense) - To help you autocomplete paths and filenames
8. [vscode-icons](https://marketplace.visualstudio.com/items?itemName=vscode-icons-team.vscode-icons) - To make your VSC explorer a bit nicer
9. [Code Spell Checker](https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.code-spell-checker) - To help catch common spelling errors

## Submitting a pull request
1. Create a feature branch from the develop branch (`feature/TASK-NR`)
2. Make sure all your commits have proper commit message (`[TASK-NR] Commit description`)
3. When creating your pull request make sure it has:
    - A proper title (use the following naming convention `[TASK-NR] Pull request title`)
    - A brief description of what the pull request does
    - (optional) Screen shots
4. Your code should pass the automation process:
    - Lint your code: `npm run lint:scss`, `npm run lint:isml` and `npm run lint:js` should run without errors
    - Build your code: `npm run dev` should run without errors
