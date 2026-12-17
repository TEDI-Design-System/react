import { Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { FileUploadFile } from '../../../helpers';
import { Text } from '../../base/typography/text/text';
import Button from '../../buttons/button/button';
import { VerticalSpacing } from '../../layout/vertical-spacing';
import {
  exampleCard,
  ExampleSteps,
  fieldWidth,
  halfWidthClassName,
  PropertyTable,
} from '../file-upload/examples/property-table';
import { SelectOnLoad } from '../file-upload/examples/select-on-load';
import { Select } from '../select/select';
import Textarea from '../textarea/textarea';
import { FileDropzone, FileDropzoneProps } from './file-dropzone';
import styles from './file-dropzone.module.scss';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.114.107?m=dev&node-id=12457-128384" target="_BLANK">Figma ↗</a><br />
 * <a href="https://www.tedi.ee/1ee8444b7/p/70876f-file-dropzone" target="_BLANK">Zeroheight ↗</a>
 */

const meta: Meta<typeof FileDropzone> = {
  component: FileDropzone,
  title: 'TEDI-Ready/Components/Form/FileDropzone',
  args: {
    name: 'file-dropzone',
  },
  argTypes: {
    label: { control: 'text' },
    tooltip: { control: 'text' },
    hideLabel: { control: 'radio', options: [false, true, 'keep-space'] },
    instructions: { control: 'text' },
    hint: { control: 'text' },
    error: { control: 'text' },
    success: { control: 'text' },
    helper: { control: false },
    duplicates: { control: 'radio', options: ['skip', 'rename', 'replace'] },
    validator: {
      control: false,
      table: {
        type: { summary: 'FileUploadValidator', detail: '(file: File) => string | null | undefined' },
      },
    },
  },
  parameters: {
    // The width and card a story is framed in are decorators, not markup a consumer writes, so they
    // stay out of "Show code".
    docs: { source: { excludeDecorators: true } },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.114.107?m=dev&node-id=12457-128384',
    },
  },
};

export default meta;
type Story = StoryObj<typeof FileDropzone>;

const Template: StoryFn<FileDropzoneProps> = (args) => <FileDropzone {...args} />;

const MAX_SIZE = 30 * 1024 ** 2;

export const Default: Story = {
  decorators: [fieldWidth],
  render: Template,
  args: {
    maxSize: MAX_SIZE,
  },
};

/**
 * `label` names the dropzone and is read out before its `instructions`. A `required` dropzone needs
 * a visible label, which carries the asterisk.
 */
export const Structure: Story = {
  parameters: {
    docs: {
      source: {
        code: `<FileDropzone name="files" maxSize={30 * 1024 ** 2} />

<FileDropzone name="files" maxSize={30 * 1024 ** 2} showRestrictions={false} />

<FileDropzone
  name="files"
  maxSize={30 * 1024 ** 2}
  multiple
  defaultFiles={[
    { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
    { id: '2', name: 'Raport.pdf' },
    { id: '3', name: 'Kokkuvõte.pdf' },
  ]}
/>

<FileDropzone name="files" label="Avalduse failid" required maxSize={30 * 1024 ** 2} />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Structure"
      rows={[
        {
          value: 'Default',
          content: <FileDropzone {...args} id="file-dropzone-structure-default" maxSize={MAX_SIZE} />,
          width: 'field',
        },
        {
          value: 'showRestrictions: false',
          content: (
            <FileDropzone {...args} id="file-dropzone-structure-no-hint" maxSize={MAX_SIZE} showRestrictions={false} />
          ),
          width: 'field',
        },
        {
          value: 'Show attachments',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-structure-attachments"
              maxSize={MAX_SIZE}
              multiple
              defaultFiles={[
                { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
                { id: '2', name: 'Raport.pdf' },
                { id: '3', name: 'Kokkuvõte.pdf' },
              ]}
            />
          ),
          width: 'field',
        },
        {
          value: 'Show label',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-structure-label"
              label="Avalduse failid"
              required
              maxSize={MAX_SIZE}
            />
          ),
          width: 'field',
        },
      ]}
    />
  ),
};

export const WithAttachment: Story = {
  name: 'With attachment',
  parameters: {
    docs: {
      source: {
        code: `// With attachments
<FileDropzone name="files" multiple accept=".jpg,.png,.pdf" maxSize={1024 ** 2} defaultFiles={files} />

// Discard rejected (the default): a rejected file is named in the error under the dropzone
<FileDropzone name="files" multiple accept=".pdf,.txt" maxSize={1024 ** 2} defaultFiles={files} />

// Keep rejected: a rejected file stays listed with its reason under its row
<FileDropzone name="files" multiple accept=".pdf,.txt" keepRejectedFiles defaultFiles={files} />

// With file size
<FileDropzone name="files" multiple showFileSize defaultFiles={files} />

// Attachment props
const progressByFile: Record<string, number> = { '3': 64 };

<FileDropzone
  name="files"
  multiple
  showFileSize
  maxSize={200 * 1024 ** 2}
  defaultFiles={files}
  attachmentProps={(file) => ({
    icon: 'description',
    progress: file.id ? progressByFile[file.id] : undefined,
  })}
/>`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="With attachment"
      rows={[
        {
          value: 'With attachments',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-attachment-list"
              multiple
              accept=".jpg,.png,.pdf"
              maxSize={1024 ** 2}
              defaultFiles={[
                { id: '1', name: 'report.pdf' },
                { id: '2', name: 'report_1.pdf' },
                { id: '3', name: 'report_2.pdf' },
              ]}
            />
          ),
          width: 'field',
        },
        {
          value: 'Discard rejected',
          content: (
            <SelectOnLoad fileNames={['Kodukülastusakt_Triin.png']}>
              <FileDropzone
                {...args}
                id="file-dropzone-attachment-discard"
                multiple
                accept=".pdf,.txt"
                maxSize={1024 ** 2}
                defaultFiles={[
                  { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
                  { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
                ]}
              />
            </SelectOnLoad>
          ),
          width: 'field',
        },
        {
          value: 'Keep rejected',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-attachment-keep"
              multiple
              accept=".pdf,.txt"
              keepRejectedFiles
              defaultFiles={[
                { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
                { id: '5', name: 'Kodukülastusakt_Triin_4.pdf', isValid: false, error: 'Fail on liiga suur' },
                { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
                { id: '3', name: 'Kodukülastusakt_Triin_3.pdf' },
                { id: '4', name: 'Kodukülastusakt_Triin.png', isValid: false, error: 'Failiformaat ei ole lubatud' },
              ]}
            />
          ),
          width: 'field',
        },
        {
          value: 'With file size',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-attachment-size"
              multiple
              showFileSize
              defaultFiles={[
                { id: '1', name: 'arve_2026_06.pdf', size: 1_200_000 },
                { id: '2', name: 'aastaaruanne_2025.pdf', size: 5_400_000 },
              ]}
            />
          ),
          width: 'field',
        },
        {
          value: 'Attachment props',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-attachment-props-row"
              multiple
              showFileSize
              maxSize={200 * 1024 ** 2}
              defaultFiles={[
                { id: '1', name: 'arve_2026_06.pdf', size: 1_200_000 },
                { id: '2', name: 'aastaaruanne_2025.pdf', size: 5_400_000 },
                { id: '3', name: 'esitlus.mp4', size: 140_000_000, isLoading: true },
              ]}
              attachmentProps={(file) => ({
                icon: 'description',
                progress: file.id === '3' ? 64 : undefined,
              })}
            />
          ),
          width: 'field',
        },
      ]}
    />
  ),
};

const stateRows: Array<{ id: string; label: string; zoneClassName?: string; props?: Partial<FileDropzoneProps> }> = [
  { id: 'default', label: 'Default' },
  { id: 'hover', label: 'Hover', zoneClassName: 'dz-hover' },
  { id: 'active', label: 'Active', zoneClassName: 'dz-active' },
  { id: 'focus', label: 'Focus', zoneClassName: 'dz-focus' },
  { id: 'drop-over', label: 'Drop over', zoneClassName: styles['tedi-file-dropzone--drop-over'] },
  {
    id: 'error',
    label: 'Error',
    props: { error: 'Fail on liiga suur. Valige mõni teine fail või vähendage suurust.' },
  },
  { id: 'disabled', label: 'Disabled', props: { disabled: true } },
];

export const States: Story = {
  render: () => (
    <PropertyTable
      property="State"
      rows={stateRows.map(({ id, label, zoneClassName, props }) => ({
        value: label,
        content: (
          <FileDropzone
            id={`state-${id}`}
            name={`state-${id}`}
            maxSize={MAX_SIZE}
            zoneClassName={zoneClassName}
            {...props}
          />
        ),
        width: 'field',
      }))}
    />
  ),
  parameters: {
    pseudo: { hover: '.dz-hover', active: '.dz-active', focusVisible: '.dz-focus' },
    docs: {
      source: {
        code: `<FileDropzone name="files" maxSize={30 * 1024 ** 2} />

<FileDropzone name="files" maxSize={30 * 1024 ** 2} error="Fail on liiga suur. Valige mõni teine fail või vähendage suurust." />

<FileDropzone name="files" maxSize={30 * 1024 ** 2} disabled />`,
      },
    },
  },
};

const services = [
  { value: 'home-care', label: 'Koduteenus' },
  { value: 'personal-assistant', label: 'Isikliku abistaja teenus' },
];

const usageFiles: FileUploadFile[] = [
  {
    id: '1',
    name: 'Kodukülastusakt_21.07.2024.pdf',
    isValid: false,
    error: 'Fail ületab lubatud suuruse, üleslaadimine ebaõnnestus',
  },
  {
    id: '2',
    name: 'Kodukülastusakt_21.07.2024.pdf',
    isValid: false,
    error: 'Fail ületab lubatud suuruse, üleslaadimine ebaõnnestus',
  },
  { id: '3', name: 'Kodukülastusakt_21.08.2024.pdf' },
  { id: '4', name: 'Kodukülastusakt_21.08.2024.pdf' },
  { id: '5', name: 'Kodukülastusakt_21.08.2024.pdf' },
];

/**
 * `zoneClassName` puts a class of your own on the drop zone alone, so the zone can be narrower than
 * the file list. The class is yours to define: the snippet shows the rule this example uses.
 */
export const UsageExample: Story = {
  name: 'Usage example',
  parameters: {
    docs: {
      source: {
        code: `<VerticalSpacing size={1}>
  <Text modifiers="italic" color="secondary">
    <Text element="span" color="danger">*</Text>
    Tärniga märgitud väljad on kohustuslikud
  </Text>
  <Select id="usage-example-service" label="Teenus" options={services} required />
  <Textarea id="usage-example-description" label="Lühikirjeldus" />
  <FileDropzone
    id="usage-example-files"
    name="usage-example-files"
    label="Manused"
    hideLabel
    multiple
    maxSize={30 * 1024 ** 2}
    defaultFiles={files}
    zoneClassName="usage-example-zone"
  />
</VerticalSpacing>

/* In your stylesheet: half the form with a 16px gap, full width below md

.usage-example-zone {
  width: calc(50% - var(--layout-grid-gutters-08));
}

@media (max-width: 767.98px) {
  .usage-example-zone {
    width: 100%;
  }
}
*/`,
      },
    },
  },
  render: () => (
    <VerticalSpacing size={1}>
      <Text modifiers="italic" color="secondary">
        <Text element="span" color="danger">
          *
        </Text>
        Tärniga märgitud väljad on kohustuslikud
      </Text>
      <Select id="usage-example-service" label="Teenus" options={services} required />
      <Textarea id="usage-example-description" label="Lühikirjeldus" />
      <FileDropzone
        id="usage-example-files"
        name="usage-example-files"
        label="Manused"
        hideLabel
        multiple
        maxSize={MAX_SIZE}
        defaultFiles={usageFiles}
        zoneClassName={halfWidthClassName}
      />
    </VerticalSpacing>
  ),
};

const FLOW_FILE = { id: '1', name: 'Kodukülastusakt_Triin.pdf', size: 943_718 };

export const UploadFlow: Story = {
  name: 'Upload flow',
  parameters: {
    docs: {
      source: {
        code: `<FileDropzone name="files" multiple maxSize={30 * 1024 ** 2} />

// Uploading: set isLoading on the file and pass its progress
<FileDropzone
  name="files"
  multiple
  showFileSize
  maxSize={30 * 1024 ** 2}
  files={files}
  onChange={setFiles}
  attachmentProps={(file) => (file.isLoading ? { progress, progressLabel: 'Üleslaadimine' } : {})}
/>`,
      },
    },
  },
  render: () => (
    <ExampleSteps
      steps={[
        {
          title: 'Default',
          content: <FileDropzone id="flow-default" name="flow-default" multiple maxSize={MAX_SIZE} />,
          width: 'field',
        },
        {
          title: 'Drop over',
          content: (
            <FileDropzone
              id="flow-drop-over"
              name="flow-drop-over"
              multiple
              maxSize={MAX_SIZE}
              zoneClassName={styles['tedi-file-dropzone--drop-over']}
            />
          ),
          width: 'field',
        },
        {
          title: 'Uploading',
          content: (
            <FileDropzone
              id="flow-uploading"
              name="flow-uploading"
              multiple
              showFileSize
              maxSize={MAX_SIZE}
              defaultFiles={[FLOW_FILE, { id: '2', name: 'esitlus.mp4', size: 140_000_000, isLoading: true }]}
              attachmentProps={(file) => (file.isLoading ? { progress: 64, progressLabel: 'Üleslaadimine' } : {})}
            />
          ),
          width: 'field',
        },
        {
          title: 'Files added',
          content: (
            <FileDropzone
              id="flow-files-added"
              name="flow-files-added"
              multiple
              showFileSize
              maxSize={MAX_SIZE}
              defaultFiles={[FLOW_FILE, { id: '2', name: 'Kodukülastusakt_Triin_2.pdf', size: 1_258_291 }]}
            />
          ),
          width: 'field',
        },
      ]}
    />
  ),
};

/**
 * By default a rejected file is left out, and the dropzone says why in its error. When the story
 * opens, it adds a `.png`, which `accept` rejects.
 */
export const ValidationDiscardingRejectedFiles: Story = {
  name: 'Validation: discarding rejected files',
  decorators: [fieldWidth, exampleCard],
  parameters: {
    docs: {
      source: {
        code: '<FileDropzone name="files" multiple showFileSize accept=".pdf,.txt" maxSize={1024 ** 2} />',
      },
    },
  },
  render: () => (
    <SelectOnLoad fileNames={['Kodukülastusakt_Triin.png']}>
      <FileDropzone
        id="file-dropzone-discarding"
        name="file-discarding"
        multiple
        showFileSize
        accept=".pdf,.txt"
        maxSize={1024 ** 2}
        defaultFiles={[FLOW_FILE, { id: '2', name: 'Kodukülastusakt_Triin_2.pdf', size: 1_258_291 }]}
      />
    </SelectOnLoad>
  ),
};

/**
 * With `keepRejectedFiles`, a rejected file stays in the list with its reason, ahead of the others,
 * until the user removes it.
 */
export const ValidationKeepingRejectedFiles: Story = {
  name: 'Validation: keeping rejected files',
  decorators: [fieldWidth, exampleCard],
  parameters: {
    docs: {
      source: {
        code: '<FileDropzone name="files" multiple showFileSize accept=".pdf,.txt" keepRejectedFiles />',
      },
    },
  },
  render: () => (
    <FileDropzone
      id="file-dropzone-keeping"
      name="file-keeping"
      multiple
      showFileSize
      accept=".pdf,.txt"
      keepRejectedFiles
      defaultFiles={[
        FLOW_FILE,
        { id: '5', name: 'Kodukülastusakt_Triin_4.pdf', isValid: false, error: 'Fail on liiga suur' },
        { id: '2', name: 'Kodukülastusakt_Triin_2.pdf', size: 1_258_291 },
        { id: '3', name: 'Kodukülastusakt_Triin_3.pdf', size: 943_718 },
        { id: '4', name: 'Kodukülastusakt_Triin.png', isValid: false, error: 'Failiformaat ei ole lubatud' },
      ]}
    />
  ),
};

/**
 * Describe the validator's rule in `hint`; the dropzone shows it after the allowed types and size.
 * When the story opens, it adds a `.png` with a space in its name, which breaks two rules.
 */
export const WithValidator: Story = {
  name: 'With validator',
  decorators: [fieldWidth, exampleCard],
  args: {
    id: 'file-dropzone-validator',
    name: 'file-validator',
    multiple: true,
    accept: '.pdf,.txt',
    maxSize: 100 * 1024,
    keepRejectedFiles: true,
    validator: (file) => (file.name.includes(' ') ? 'Failinimes ei tohi olla tühikuid' : null),
    hint: 'Failinimes ei tohi olla tühikuid.',
  },
  render: (args) => (
    <SelectOnLoad fileNames={['taotlus scan lk 1.png']}>
      <FileDropzone {...args} />
    </SelectOnLoad>
  ),
};

/**
 * `hint` is guidance of your own, added after the restrictions in the same line.
 * `showRestrictions={false}` hides only the restrictions: `hint` and rejection errors still show.
 */
export const WithRestrictions: Story = {
  name: 'With restrictions',
  parameters: {
    docs: {
      source: {
        code: `<FileDropzone name="files" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} />
<FileDropzone name="files" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} hint="Lisa allkirjastatud avalduse koopia." />
<FileDropzone name="files" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} showRestrictions={false} hint="JPG, PNG, PDF suurusega kuni 1 MB." />`,
      },
    },
  },
  render: (args) => (
    <PropertyTable
      property="Hint"
      rows={[
        {
          value: 'Restrictions',
          content: <FileDropzone {...args} id="file-dropzone-hint-own" accept=".jpg,.png,.pdf" maxSize={1024 ** 2} />,
          width: 'field',
        },
        {
          value: 'Restrictions + hint',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-hint-extra"
              accept=".jpg,.png,.pdf"
              maxSize={1024 ** 2}
              hint="Lisa allkirjastatud avalduse koopia."
            />
          ),
          width: 'field',
        },
        {
          value: 'showRestrictions: false + hint',
          content: (
            <FileDropzone
              {...args}
              id="file-dropzone-hint-replaced"
              accept=".jpg,.png,.pdf"
              maxSize={1024 ** 2}
              showRestrictions={false}
              hint="JPG, PNG, PDF suurusega kuni 1 MB."
            />
          ),
          width: 'field',
        },
      ]}
    />
  ),
};

/**
 * Pass `files` and `onChange` to control the file list from the parent component, for example to
 * clear it after a successful upload.
 */
export const ControlledClearing: Story = {
  name: 'Controlled clearing',
  decorators: [fieldWidth],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => {
    const [files, setFiles] = React.useState<FileUploadFile[]>([
      { id: '1', name: 'Kodukülastusakt_Triin.pdf' },
      { id: '2', name: 'Kodukülastusakt_Triin_2.pdf' },
      { id: '3', name: 'Kodukülastusakt_Triin_3.pdf' },
    ]);

    return (
      <VerticalSpacing size={1}>
        <FileDropzone {...args} files={files} onChange={setFiles} />
        <div>
          <Button onClick={() => setFiles([])}>Clear files</Button>
        </div>
        <pre>{JSON.stringify({ files: files.map((file) => file.name) }, null, 2)}</pre>
      </VerticalSpacing>
    );
  },
  args: {
    id: 'file-dropzone-controlled',
    name: 'file-controlled',
    multiple: true,
    maxSize: MAX_SIZE,
  },
};
