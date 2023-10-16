/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { useEffect } from 'react';
import grapesjs from 'grapesjs';
import plugin1 from 'grapesjs-preset-webpage';
import plugin2 from 'grapesjs-blocks-basic';
import plugin3 from 'grapesjs-custom-code';
import Resource from '../helpers/resources';
import { getGlobalUrls, getEditorStylesheet } from '../helpers';

let editor;
const api = getGlobalUrls();
const editorStylesheet = getEditorStylesheet();

/**
 * @component
 * @returns {ReactElement} Component for rendering visual builder UI
 */
function WebBuilder({
    media, content, setLoading, loadMedia
}) {
    useEffect(() => {
        editor = grapesjs.init({
            color: 'white',
            container: '#gjs',
            height: '700px',
            width: '100%',
            plugins: [plugin1, plugin2, plugin3],
            storageManager: { type: null },
            styleManager: false,
            exportWrapper: false,
            deviceManager: {
                devices: [
                    {
                        id: 'desktop',
                        name: Resource.msg('viewDesktop', 'visualBuilder', null),
                        width: ''
                    },
                    {
                        id: 'tablet',
                        name: Resource.msg('viewTablet', 'visualBuilder', null),
                        width: '768px',
                        widthMedia: '992px'
                    },
                    {
                        id: 'mobilePortrait',
                        name: Resource.msg('viewMobile', 'visualBuilder', null),
                        width: '320px',
                        widthMedia: '575px'
                    }
                ]
            },
            assetManager: {
                assets: [],
                storeOnChange: true,
                storeAfterUpload: true,
                upload: api?.uploadMedia
            },
            pluginsOpts: {
                [plugin2]: {
                    blocks: ['column1', 'column2', 'column3', 'text', 'link', 'image', 'video', 'map'],
                    category: Resource.msg('categoryBasic', 'visualBuilder', null),
                    flexGrid: true,
                    stylePrefix: 'osf-bl-',
                    addBasicStyle: true,
                    labelColumn1: Resource.msg('labelColumn1', 'visualBuilder', null),
                    labelColumn2: Resource.msg('labelColumn2', 'visualBuilder', null),
                    labelColumn3: Resource.msg('labelColumn3', 'visualBuilder', null),
                    labelText: Resource.msg('labelText', 'visualBuilder', null),
                    labelLink: Resource.msg('labelLink', 'visualBuilder', null),
                    labelImage: Resource.msg('labelImage', 'visualBuilder', null),
                    labelVideo: Resource.msg('labelVideo', 'visualBuilder', null),
                    labelMap: Resource.msg('labelMap', 'visualBuilder', null),
                    rowHeight: 75
                },
                [plugin1]: {
                    blocks: ['text-basic'],
                    showStylesOnChange: false,
                    useCustomTheme: true,
                    styleManager: false
                },
                [plugin3]: {
                    blockCustomCode: {
                        label: Resource.msg('labelCustomCode', 'visualBuilder', null),
                        category: Resource.msg('categoryExtra', 'visualBuilder', null)
                    },
                    modalTitle: Resource.msg('labelInsertCode', 'visualBuilder', null),
                    buttonLabel: Resource.msg('ctaSave', 'global', null)
                }
            },
            panels: {
                defaults: []
            },
            blockManager: {},
            layerManager: {},
            canvas: {
                styles: [editorStylesheet],
            },
        });

        editor.on('load', () => {
            let styleManager = editor.StyleManager;
            let fontProperty = styleManager.getProperty('typography', 'font-family');
            let options = fontProperty.getOptions() || [];
            options = options.concat([
                { id: '"Lynstone", "kozuka-gothic-pro", sans-serif', label: 'Lynstone' },
                { id: '"Banana", "kozuka-gothic-pro", sans-serif', label: 'Banana' }
            ]);
            fontProperty.setOptions(options);
            styleManager.render();

            if (content) {
                editor.setComponents(content);
            }
        });

        editor.on('asset:upload:start', () => {
            setLoading(true);
        });

        editor.on('asset:upload:end', () => {
            setLoading(false);
            loadMedia();
        });

        editor.on('load', () => {
            if (content) {
                editor.setComponents(content?.markup);
            }
        });
    }, []);

    useEffect(() => {
        editor.AssetManager.add(media.map(img => img.src));
    }, [media]);

    return <div id="gjs"></div>;
}

export default WebBuilder;
export { editor };

/**
 * Returns the formatted content of an editor instance as a string.
 *
 * @param {Editor} editorInstance - The editor instance to extract the content from.
 * @returns {string} The formatted content of the editor instance, including CSS styles and HTML content without the <body> tags.
 */
export function getContent(editorInstance) {
    let formattedContent = '';
    const tmpStyle = `<style>${editorInstance.getCss()}</style>`;
    const tmpHtml = editorInstance.getHtml({
        cleanId: true
    });
    formattedContent = tmpStyle + (tmpHtml ? tmpHtml.replace(/<body.*?>|<\/body>/gi, '') : '');

    return formattedContent;
}
