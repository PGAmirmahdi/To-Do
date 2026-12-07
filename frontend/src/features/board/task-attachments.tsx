import { useRef, useState } from 'react';
import { Box, ButtonBase, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined';
import AttachFileRounded from '@mui/icons-material/AttachFileRounded';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';

import { faNumber } from 'src/lib/format';
import { TaskIconAction } from './task-icon-action';
import type { FileAttachment } from './types';

const acceptedFiles = '.jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.rar';

export function TaskAttachments({ files, editable, busy, onUpload, onRemove }: {
  files: FileAttachment[];
  editable: boolean;
  busy: boolean;
  onUpload: (files: File[]) => void;
  onRemove: (id: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [hover, setHover] = useState(false);

  function pick(files: FileList | null) {
    if (!busy && files?.length) onUpload(Array.from(files));
  }

  return <Stack component="section" aria-label="پیوست‌ها" spacing={1.1}>
    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.75 }}>
      <AttachFileRounded color="action" fontSize="small" />
      <Typography variant="subtitle2">پیوست‌ها</Typography>
    </Stack>
    {editable && <Box sx={{ position: 'relative' }}
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        dragDepth.current++;
        if (!busy) setHover(true);
      }}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = busy ? 'none' : 'copy';
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setHover(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        dragDepth.current = 0;
        setHover(false);
        pick(event.dataTransfer.files);
      }}>
      <ButtonBase type="button" onClick={() => input.current?.click()} disabled={busy} aria-label="افزودن پیوست"
        data-attachment-dropzone sx={{
          display: 'flex', flexDirection: 'column', gap: 0.6, width: 1, p: 2, border: '2px dashed',
          borderRadius: 2, borderColor: hover ? 'primary.main' : 'divider', bgcolor: hover ? 'primary.lighter' : 'background.neutral',
          '&:hover, &.Mui-focusVisible': { bgcolor: 'primary.lighter', borderColor: 'primary.main' },
        }}>
        <CloudUploadOutlined color="primary" />
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          {busy ? 'در حال ارسال فایل‌ها…' : 'فایل‌ها را اینجا رها کنید یا برای انتخاب کلیک کنید'}
        </Typography>
      </ButtonBase>
      <input ref={input} hidden type="file" multiple accept={acceptedFiles} onChange={(event) => {
        pick(event.target.files);
        event.target.value = '';
      }} />
    </Box>}
    {!files.length && !editable && <Typography variant="body2" color="text.secondary">پیوستی ثبت نشده است.</Typography>}
    {files.map((file) => <Stack key={file.id} direction="row" sx={{ alignItems: 'center', gap: 1, p: 0.6, borderRadius: 1, bgcolor: 'background.neutral' }}>
      <Tooltip title={'دانلود ' + file.name}>
        <IconButton component="a" href={file.url} aria-label={'دانلود ' + file.name} size="small"><DownloadRounded fontSize="small" /></IconButton>
      </Tooltip>
      <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{file.name}</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>{faNumber.format(Math.ceil(file.size / 1024))} کیلوبایت</Typography>
      {editable && <TaskIconAction color="error" label={'حذف ' + file.name} disabled={busy} onClick={() => onRemove(file.id)}>
        <DeleteOutlineRounded fontSize="small" />
      </TaskIconAction>}
    </Stack>)}
  </Stack>;
}
