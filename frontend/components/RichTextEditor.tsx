import dynamic from 'next/dynamic';

// CKEditor chỉ chạy phía trình duyệt (không hỗ trợ SSR)
const RichTextEditor: any = dynamic(() => import('./RichTextEditorInner'), { ssr: false });

export default RichTextEditor;
