import React, { useRef } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  ClassicEditor,
  Autoformat,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Subscript,
  Superscript,
  BlockQuote,
  Heading,
  Link,
  List,
  TodoList,
  Paragraph,
  Table,
  TableToolbar,
  TableProperties,
  TableCellProperties,
  TableCaption,
  TableColumnResize,
  Image,
  ImageToolbar,
  ImageCaption,
  ImageStyle,
  ImageResize,
  ImageUpload,
  LinkImage,
  MediaEmbed,
  SourceEditing,
  CodeBlock,
  HorizontalLine,
  Alignment,
  Font,
  Highlight,
  RemoveFormat,
  FindAndReplace,
  GeneralHtmlSupport,
  Essentials
} from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';

// Custom upload adapter kết nối trực tiếp với backend
class CustomUploadAdapter {
  constructor(loader, uploadFn) {
    this.loader = loader;
    this.uploadFn = uploadFn;
  }

  upload() {
    return this.loader.file.then((file) => {
      return new Promise((resolve, reject) => {
        this.uploadFn(file)
          .then((res) => {
            const url = typeof res === 'string' ? res : (res?.url || res?.default);
            if (url) {
              resolve({ default: url });
            } else {
              reject(new Error('Không tìm thấy đường dẫn ảnh phản hồi từ server.'));
            }
          })
          .catch((err) => {
            const errorMsg =
              err?.response?.data?.message || err?.message || 'Tải ảnh lên máy chủ thất bại.';
            reject(new Error(errorMsg));
          });
      });
    });
  }

  abort() {
    // Có thể triển khai abort controller nếu cần
  }
}

export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Nhập nội dung bài viết...',
  onImageUpload,
  minHeight = '380px',
  disabled = false
}) {
  const editorRef = useRef(null);

  const editorConfiguration = {
    licenseKey: 'GPL',
    placeholder,
    plugins: [
      Essentials,
      Autoformat,
      Paragraph,
      Heading,
      Bold,
      Italic,
      Underline,
      Strikethrough,
      Code,
      Subscript,
      Superscript,
      RemoveFormat,
      Font,
      Alignment,
      List,
      TodoList,
      Link,
      LinkImage,
      Image,
      ImageToolbar,
      ImageCaption,
      ImageStyle,
      ImageResize,
      ImageUpload,
      Table,
      TableToolbar,
      TableProperties,
      TableCellProperties,
      TableCaption,
      TableColumnResize,
      BlockQuote,
      CodeBlock,
      HorizontalLine,
      MediaEmbed,
      Highlight,
      FindAndReplace,
      SourceEditing,
      GeneralHtmlSupport
    ],
    toolbar: {
      items: [
        'undo',
        'redo',
        '|',
        'sourceEditing',
        '|',
        'heading',
        '|',
        'fontSize',
        'fontFamily',
        'fontColor',
        'fontBackgroundColor',
        '|',
        'bold',
        'italic',
        'underline',
        'strikethrough',
        'code',
        'subscript',
        'superscript',
        'removeFormat',
        '|',
        'alignment',
        '|',
        'bulletedList',
        'numberedList',
        'todoList',
        'outdent',
        'indent',
        '|',
        'link',
        'uploadImage',
        'insertTable',
        'blockQuote',
        'codeBlock',
        'horizontalLine',
        'mediaEmbed',
        '|',
        'highlight',
        'findAndReplace'
      ],
      shouldNotGroupWhenFull: false
    },
    heading: {
      options: [
        { model: 'paragraph', title: 'Đoạn văn (Normal)', class: 'ck-heading_paragraph' },
        { model: 'heading1', view: 'h1', title: 'Tiêu đề H1 (Chính)', class: 'ck-heading_heading1' },
        { model: 'heading2', view: 'h2', title: 'Tiêu đề H2 (Mục lớn)', class: 'ck-heading_heading2' },
        { model: 'heading3', view: 'h3', title: 'Tiêu đề H3 (Mục nhỏ)', class: 'ck-heading_heading3' },
        { model: 'heading4', view: 'h4', title: 'Tiêu đề H4 (Phụ)', class: 'ck-heading_heading4' }
      ]
    },
    image: {
      toolbar: [
        'imageStyle:inline',
        'imageStyle:block',
        'imageStyle:side',
        '|',
        'toggleImageCaption',
        'imageTextAlternative',
        '|',
        'linkImage',
        '|',
        'resizeImage'
      ]
    },
    table: {
      contentToolbar: [
        'tableColumn',
        'tableRow',
        'mergeTableCells',
        'tableProperties',
        'tableCellProperties'
      ]
    },
    htmlSupport: {
      allow: [
        {
          name: /.*/,
          attributes: true,
          classes: true,
          styles: true
        }
      ]
    },
    extraPlugins: [
      function (editor) {
        if (onImageUpload) {
          const fileRepo = editor.plugins.get('FileRepository');
          if (fileRepo) {
            fileRepo.createUploadAdapter = (loader) => {
              return new CustomUploadAdapter(loader, onImageUpload);
            };
          }
        }
      }
    ]
  };

  return (
    <div className="custom-ckeditor-wrapper">
      <style>{`
        .custom-ckeditor-wrapper {
          --ck-z-default: 1060;
          --ck-z-modal: 1070;
        }
        .custom-ckeditor-wrapper .ck-editor__editable_inline {
          min-height: ${minHeight};
          font-family: inherit;
          font-size: 15px;
          line-height: 1.6;
        }
        .custom-ckeditor-wrapper .ck.ck-editor__top .ck-sticky-panel .ck-toolbar {
          border-top-left-radius: 6px;
          border-top-right-radius: 6px;
          border-color: #dee2e6;
        }
        .custom-ckeditor-wrapper .ck.ck-content {
          border-bottom-left-radius: 6px;
          border-bottom-right-radius: 6px;
          border-color: #dee2e6;
        }
        .custom-ckeditor-wrapper .ck.ck-toolbar {
          background-color: #f8f9fa;
        }
        /* Phóng to ảnh trong trình soạn thảo */
        .custom-ckeditor-wrapper .ck-content img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
        }
      `}</style>
      <CKEditor
        editor={ClassicEditor}
        config={editorConfiguration}
        data={value || ''}
        disabled={disabled}
        onReady={(editor) => {
          editorRef.current = editor;
        }}
        onChange={(event, editor) => {
          const data = editor.getData();
          if (onChange) {
            onChange(data);
          }
        }}
      />
    </div>
  );
}
