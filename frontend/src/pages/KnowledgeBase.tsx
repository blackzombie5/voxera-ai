import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Table,
  Badge,
  Button,
  Input,
  Select,
  Modal,
  Spinner,
  EmptyState,
  Pagination,
  DropdownMenu,
  Tabs,
  Textarea,
  Dropzone,
} from '../components/UI';
import {
  Search,
  FileText,
  Upload,
  Download,
  MoreHorizontal,
  Eye,
  Edit,
  Filter,
  Trash2,
  Loader2,
  Sparkles,
  Database,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react';
import type { KnowledgeDocument, PaginatedResponse, RetrievedChunk } from '../types';
import { clsx } from 'clsx';

const sourceConfig = {
  manual: { label: 'Manual', color: 'text-voxera-blue' },
  faq: { label: 'FAQ', color: 'text-voxera-violet' },
  policy: { label: 'Policy', color: 'text-green-400' },
  product: { label: 'Product', color: 'text-yellow-400' },
  api: { label: 'API Docs', color: 'text-red-400' },
  other: { label: 'Other', color: 'text-voxera-blue-light/50' },
} as const;

export function KnowledgeBase() {
  const { hasRole } = useAuth();
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocument | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<RetrievedChunk[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [testQuery, setTestQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [reindexing, setReindexing] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.listDocuments({
        source: sourceFilter === 'all' ? undefined : sourceFilter as any,
        page: currentPage,
        page_size: pageSize,
      });
      setDocuments(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total);
    } catch (err) {
      console.error('Failed to load documents:', err);
      setError('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [sourceFilter, currentPage, pageSize]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleViewDocument = async (doc: KnowledgeDocument) => {
    setDetailLoading(true);
    try {
      const fullDoc = await api.getDocument(doc.id);
      setSelectedDoc(fullDoc);
      setShowDetail(true);
    } catch (err) {
      console.error('Failed to load document:', err);
      setError('Failed to load document details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      await api.deleteDocument(docId);
      fetchDocuments();
    } catch (err) {
      console.error('Failed to delete document:', err);
      setError('Failed to delete document');
    }
  };

  const handleReindex = async (docId: string) => {
    setReindexing(docId);
    try {
      await api.reindexDocument(docId);
      fetchDocuments();
    } catch (err) {
      console.error('Failed to reindex document:', err);
      setError('Failed to reindex document');
    } finally {
      setReindexing(null);
    }
  };

  const handleUpload = async (files: File[]) => {
    setUploading(true);
    try {
      for (const file of files) {
        const text = await file.text();
        await api.uploadDocument({
          title: file.name.replace(/\.[^/.]+$/, ''),
          content: text,
          source: 'manual',
          filename: file.name,
        });
      }
      fetchDocuments();
      setShowUpload(false);
    } catch (err) {
      console.error('Failed to upload document:', err);
      setError('Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleSearch = async () => {
    if (!testQuery.trim()) return;
    setSearchLoading(true);
    try {
      const results = await api.searchKnowledge(testQuery, 5);
      setSearchResults(results);
    } catch (err) {
      console.error('Search failed:', err);
      setError('Search failed');
    } finally {
      setSearchLoading(false);
    }
  };

  const sourceOptions = [
    { value: 'all', label: 'All Sources' },
    { value: 'manual', label: 'Manual' },
    { value: 'faq', label: 'FAQ' },
    { value: 'policy', label: 'Policy' },
    { value: 'product', label: 'Product' },
    { value: 'api', label: 'API Docs' },
    { value: 'other', label: 'Other' },
  ];

  const formatDate = (date: string) => new Date(date).toLocaleString();

  const truncate = (text: string, length: number) => {
    if (text.length <= length) return text;
    return text.slice(0, length) + '...';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Knowledge Base</h1>
          <p className="text-voxera-blue-light/60 mt-1">Manage RAG documents and test retrieval</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button onClick={() => setShowUpload(true)} leftIcon={<Upload className="w-4 h-4" />}>
            Upload Document
          </Button>
          <Input
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="w-64"
          />
          <Select
            value={sourceFilter}
            onChange={(e) => { setSourceFilter(e.target.value); setCurrentPage(1); }}
            options={sourceOptions}
            className="w-40"
            leftIcon={<Filter className="w-4 h-4" />}
          />
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card variant="glass" padding="md" className="text-center">
          <Database className="w-6 h-6 mx-auto mb-2 text-voxera-blue" />
          <p className="text-2xl font-bold text-white">{totalItems}</p>
          <p className="text-xs text-voxera-blue-light/60">Documents</p>
        </Card>
        <Card variant="glass" padding="md" className="text-center">
          <Sparkles className="w-6 h-6 mx-auto mb-2 text-voxera-violet" />
          <p className="text-2xl font-bold text-white">
            {documents.reduce((sum, d) => sum + d.chunk_count, 0)}
          </p>
          <p className="text-xs text-voxera-blue-light/60">Total Chunks</p>
        </Card>
        <Card variant="glass" padding="md" className="text-center">
          <FileText className="w-6 h-6 mx-auto mb-2 text-green-400" />
          <p className="text-2xl font-bold text-white">
            {documents.filter(d => d.indexed).length}
          </p>
          <p className="text-xs text-voxera-blue-light/60">Indexed</p>
        </Card>
        <Card variant="glass" padding="md" className="text-center">
          <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-yellow-400" />
          <p className="text-2xl font-bold text-white">
            {documents.filter(d => !d.indexed).length}
          </p>
          <p className="text-xs text-voxera-blue-light/60">Pending</p>
        </Card>
      </div>

      {/* Documents Table */}
      <Card variant="glass" padding="none">
        {loading ? (
          <CardContent>
            <div className="py-8"><Spinner size="lg" /></div>
          </CardContent>
        ) : documents.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<FileText className="w-12 h-12" />}
              title="No documents found"
              description={searchQuery || sourceFilter !== 'all' ? 'Try adjusting your filters' : 'Upload your first document to get started'}
              action={
                <Button onClick={() => setShowUpload(true)} leftIcon={<Upload className="w-4 h-4" />}>
                  Upload Document
                </Button>
              }
            />
          </CardContent>
        ) : (
          <>
            <Table<KnowledgeDocument>
              columns={[
                {
                  key: 'title',
                  header: 'Title',
                  render: (row) => (
                    <div>
                      <p className="font-medium text-white truncate max-w-xs">{row.title}</p>
                      <p className="text-xs text-voxera-blue-light/60 font-mono">{row.filename}</p>
                    </div>
                  ),
                },
                {
                  key: 'source',
                  header: 'Source',
                  render: (row) => (
                    <Badge variant="default" className={sourceConfig[row.source as keyof typeof sourceConfig]?.color || ''}>
                      {sourceConfig[row.source as keyof typeof sourceConfig]?.label || row.source}
                    </Badge>
                  ),
                },
                {
                  key: 'chunk_count',
                  header: 'Chunks',
                  render: (row) => (
                    <span className="text-voxera-blue-light/80">{row.chunk_count}</span>
                  ),
                },
                {
                  key: 'indexed',
                  header: 'Status',
                  render: (row) => (
                    <Badge variant={row.indexed ? 'success' : 'warning'} dot>
                      {row.indexed ? 'Indexed' : 'Pending'}
                    </Badge>
                  ),
                },
                {
                  key: 'created_at',
                  header: 'Created',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{formatDate(row.created_at)}</span>
                  ),
                },
                {
                  key: 'updated_at',
                  header: 'Updated',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{formatDate(row.updated_at)}</span>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (row) => (
                    <DropdownMenu
                      trigger={
                        <Button variant="ghost" size="sm" className="p-1.5">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      }
                      items={[
                        {
                          label: 'View Content',
                          icon: <Eye className="w-4 h-4" />,
                          onClick: () => handleViewDocument(row),
                        },
                        !row.indexed && hasRole('operator') && {
                          label: 'Index Document',
                          icon: <Sparkles className="w-4 h-4" />,
                          onClick: () => handleReindex(row.id),
                          disabled: reindexing === row.id,
                        },
                        row.indexed && hasRole('operator') && {
                          label: 'Re-index',
                          icon: <Loader2 className="w-4 h-4" />,
                          onClick: () => handleReindex(row.id),
                          disabled: reindexing === row.id,
                        },
                        hasRole('admin') && {
                          label: 'Delete',
                          icon: <Trash2 className="w-4 h-4" />,
                          variant: 'danger',
                          onClick: () => handleDelete(row.id),
                        },
                      ].filter(Boolean) as any}
                    />
                  ),
                },
              ]}
              data={documents}
              keyExtractor={(row) => row.id}
              hoverable
              onRowClick={handleViewDocument}
            />
            <div className="px-6 py-4 border-t border-voxera-blue/20">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                showPageSize
                pageSize={pageSize}
                onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
              />
            </div>
          </>
        )}
      </Card>

      {/* Search Test Panel */}
      <Card variant="glass" padding="lg" className="mt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-voxera-violet" />
            Test Retrieval
          </h3>
          <Badge variant="default" className="text-xs">
            Top 5 Results
          </Badge>
        </div>
        <div className="flex gap-3 mb-4">
          <Input
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Enter a query to test knowledge retrieval..."
            className="flex-1"
            leftIcon={<Search className="w-4 h-4" />}
          />
          <Button onClick={handleSearch} disabled={searchLoading || !testQuery.trim()}>
            {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
          </Button>
        </div>

        {searchResults.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-voxera-blue-light">Results:</h4>
            {searchResults.map((chunk, idx) => (
              <div key={idx} className="p-4 bg-voxera-charcoal/50 rounded-lg border border-voxera-blue/10">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-voxera-blue-light/60 bg-voxera-charcoal px-2 py-0.5 rounded">
                      #{idx + 1}
                    </span>
                    <span className="text-xs text-voxera-blue-light/50">
                      Score: {chunk.score.toFixed(3)}
                    </span>
                    <Badge variant="default" className={sourceConfig[chunk.document_source as keyof typeof sourceConfig]?.color || ''}>
                      {sourceConfig[chunk.document_source as keyof typeof sourceConfig]?.label || chunk.document_source}
                    </Badge>
                  </div>
                  <span className="text-xs text-voxera-blue-light/50">
                    {chunk.document_title}
                  </span>
                </div>
                <p className="text-voxera-blue-light/80 text-sm whitespace-pre-wrap max-h-32 overflow-y-auto">
                  {chunk.content}
                </p>
              </div>
            ))}
          </div>
        )}

        {testQuery && searchResults.length === 0 && !searchLoading && (
          <p className="text-center text-voxera-blue-light/50 py-4">No results found for your query</p>
        )}
      </Card>

      {/* Document Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => { setShowDetail(false); setSelectedDoc(null); }}
        title={selectedDoc ? selectedDoc.title : 'Document Details'}
        size="xl"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : selectedDoc ? (
          <div className="space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
              <div>
                <h3 className="text-xl font-bold text-white">{selectedDoc.title}</h3>
                <p className="text-voxera-blue-light/60 mt-1">{selectedDoc.filename} • {selectedDoc.source}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={selectedDoc.indexed ? 'success' : 'warning'} dot>
                  {selectedDoc.indexed ? 'Indexed' : 'Not Indexed'}
                </Badge>
                <Badge variant="default" className={sourceConfig[selectedDoc.source as keyof typeof sourceConfig]?.color || ''}>
                  {sourceConfig[selectedDoc.source as keyof typeof sourceConfig]?.label || selectedDoc.source}
                </Badge>
              </div>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card variant="glass" padding="md">
                <p className="text-xs text-voxera-blue-light/50">Chunks</p>
                <p className="text-2xl font-bold text-white">{selectedDoc.chunk_count}</p>
              </Card>
              <Card variant="glass" padding="md">
                <p className="text-xs text-voxera-blue-light/50">Created</p>
                <p className="text-sm font-medium text-white">{formatDate(selectedDoc.created_at)}</p>
              </Card>
              <Card variant="glass" padding="md">
                <p className="text-xs text-voxera-blue-light/50">Updated</p>
                <p className="text-sm font-medium text-white">{formatDate(selectedDoc.updated_at)}</p>
              </Card>
            </div>

            {/* Content */}
            <Card variant="glass" padding="lg">
              <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-voxera-blue" />
                Content
              </h4>
              <div className="max-h-[50vh] overflow-y-auto p-4 bg-voxera-charcoal/30 rounded-lg border border-voxera-blue/10">
                <pre className="text-voxera-blue-light/80 text-sm whitespace-pre-wrap font-mono">
                  {selectedDoc.content}
                </pre>
              </div>
            </Card>

            {/* Chunks Preview */}
            {selectedDoc.chunks && selectedDoc.chunks.length > 0 && (
              <Card variant="glass" padding="lg">
                <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                  <Database className="w-4 h-4 text-voxera-violet" />
                  Indexed Chunks ({selectedDoc.chunks.length})
                </h4>
                <div className="space-y-3 max-h-[40vh] overflow-y-auto">
                  {selectedDoc.chunks.map((chunk, idx) => (
                    <div key={idx} className="p-3 bg-voxera-charcoal/50 rounded-lg border border-voxera-blue/10">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-voxera-blue-light/60 bg-voxera-charcoal px-2 py-0.5 rounded">
                          Chunk {idx + 1}
                        </span>
                        {chunk.metadata && Object.keys(chunk.metadata).length > 0 && (
                          <span className="text-xs text-voxera-blue-light/50">
                            {JSON.stringify(chunk.metadata)}
                          </span>
                        )}
                      </div>
                      <p className="text-voxera-blue-light/80 text-sm whitespace-pre-wrap max-h-24 overflow-y-auto">
                        {chunk.content}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-voxera-blue/20">
              {!selectedDoc.indexed && hasRole('operator') && (
                <Button onClick={() => handleReindex(selectedDoc.id)} disabled={reindexing === selectedDoc.id} leftIcon={<Sparkles className="w-4 h-4" />}>
                  {reindexing === selectedDoc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Index Document'}
                </Button>
              )}
              {selectedDoc.indexed && hasRole('operator') && (
                <Button onClick={() => handleReindex(selectedDoc.id)} disabled={reindexing === selectedDoc.id} variant="secondary" leftIcon={<Loader2 className="w-4 h-4" />}>
                  {reindexing === selectedDoc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Re-index'}
                </Button>
              )}
              {hasRole('admin') && (
                <Button variant="danger" onClick={() => handleDelete(selectedDoc.id)} leftIcon={<Trash2 className="w-4 h-4" />}>
                  Delete Document
                </Button>
              )}
            </div>
          </div>
        ) : (
          <p className="text-center text-voxera-blue-light/60 py-8">Select a document to view details</p>
        )}
      </Modal>

      {/* Upload Modal */}
      <Modal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        title="Upload Document"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-voxera-blue-light/70">Drag and drop or click to select text files (.txt, .md, .json, .csv, .pdf)</p>
          <Dropzone
            onFilesSelected={handleUpload}
            accept=".txt,.md,.json,.csv,.pdf"
            maxSize={10 * 1024 * 1024}
            disabled={uploading}
          >
            {({ isDragActive, getRootProps, getInputProps }) => (
              <div
                {...getRootProps()}
                className={clsx(
                  'relative border-2 border-dashed rounded-xl p-8 text-center transition-colors',
                  isDragActive
                    ? 'border-voxera-blue bg-voxera-blue/10'
                    : 'border-voxera-blue/30 hover:border-voxera-blue/50'
                )}
              >
                <input {...getInputProps()} />
                <Upload className="w-12 h-12 mx-auto mb-4 text-voxera-blue-light/50" />
                <p className="text-white mb-1">{isDragActive ? 'Drop files here...' : 'Click or drag files to upload'}</p>
                <p className="text-xs text-voxera-blue-light/50">Supports: .txt, .md, .json, .csv, .pdf (max 10MB)</p>
              </div>
            )}
          </Dropzone>
          {uploading && (
            <div className="flex items-center justify-center gap-3">
              <Spinner />
              <span className="text-voxera-blue-light">Uploading and indexing...</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-voxera-blue/20">
            <Button variant="secondary" onClick={() => setShowUpload(false)} disabled={uploading}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}