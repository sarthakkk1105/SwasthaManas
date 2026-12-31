import React, { useEffect, useRef, useState } from "react";
import {
  Upload,
  Search,
  Filter,
  Share2,
  Eye,
  Plus,
  BookOpen,
  Video,
  FileText,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import Card from "../components/Card";
import Modal from "../components/Modal";
import { mockApi } from "../services/mockApi";
import { Resource } from "../types";
import { useToast } from "@student/components/Toast";
import { isSafeHttpUrl } from "@student/utils/security";

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

const ACCEPTED_TYPES: Record<
  Resource["type"],
  { accept: string; extensions: string[]; mimePrefixes: string[]; hint: string }
> = {
  pdf: {
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    mimePrefixes: ["application/pdf"],
    hint: "PDF files up to 50MB",
  },
  video: {
    accept: ".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime",
    extensions: [".mp4", ".webm", ".mov"],
    mimePrefixes: ["video/"],
    hint: "MP4, WebM, or MOV videos up to 50MB",
  },
  article: {
    accept: ".pdf,.doc,.docx,.txt,.md,application/pdf,application/msword,text/plain",
    extensions: [".pdf", ".doc", ".docx", ".txt", ".md"],
    mimePrefixes: ["application/pdf", "application/msword", "application/vnd.openxmlformats", "text/"],
    hint: "PDF, DOC, DOCX, TXT, or MD up to 50MB",
  },
  worksheet: {
    accept: ".pdf,.doc,.docx,.xlsx,.csv,application/pdf,application/msword,text/csv",
    extensions: [".pdf", ".doc", ".docx", ".xlsx", ".csv"],
    mimePrefixes: ["application/pdf", "application/msword", "application/vnd.openxmlformats", "text/csv"],
    hint: "PDF, DOC, DOCX, XLSX, or CSV up to 50MB",
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateResourceFile(file: File, resourceType: Resource["type"]): string | null {
  if (file.size <= 0) {
    return "The selected file appears to be empty.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 50MB.`;
  }

  const rule = ACCEPTED_TYPES[resourceType];
  const lowerName = file.name.toLowerCase();
  const hasValidExt = rule.extensions.some((ext) => lowerName.endsWith(ext));
  const hasValidMime =
    file.type !== "" && rule.mimePrefixes.some((prefix) => file.type.startsWith(prefix));

  if (!hasValidExt && !hasValidMime) {
    return `Invalid file format for "${resourceType}". Accepted: ${rule.hint}.`;
  }

  return null;
}

const Resources: React.FC = () => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [resources, setResources] = useState<Resource[]>([]);
  const [filteredResources, setFilteredResources] = useState<Resource[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [formError, setFormError] = useState("");

  const [newResource, setNewResource] = useState({
    title: "",
    description: "",
    category: "stress" as Resource["category"],
    type: "pdf" as Resource["type"],
    url: "",
  });

  useEffect(() => {
    const fetchResources = async () => {
      const data = await mockApi.getResources();
      setResources(data);
      setFilteredResources(data);
    };
    fetchResources();

    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    let filtered = resources;

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      filtered = filtered.filter(
        (resource) =>
          resource.title.toLowerCase().includes(q) ||
          resource.description.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((resource) => resource.category === categoryFilter);
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter((resource) => resource.type === typeFilter);
    }

    setFilteredResources(filtered);
  }, [resources, searchTerm, categoryFilter, typeFilter]);

  const handleFileSelection = (file: File | null, targetType: Resource["type"] = newResource.type) => {
    setUploadError("");
    if (!file) return;

    const validationError = validateResourceFile(file, targetType);
    if (validationError) {
      setSelectedFile(null);
      setUploadError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setUploadError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleTypeChange = (nextType: Resource["type"]) => {
    setNewResource((prev) => ({ ...prev, type: nextType }));
    if (selectedFile) {
      const err = validateResourceFile(selectedFile, nextType);
      if (err) {
        setSelectedFile(null);
        setUploadError(err);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setUploadError("");
      }
    } else {
      setUploadError("");
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelection(file);
  };

  const handleAddResource = async () => {
    setFormError("");
    if (!newResource.title.trim() || !newResource.description.trim()) {
      setFormError("Please enter both a resource title and description.");
      return;
    }
    if (uploadError) {
      setFormError(uploadError);
      return;
    }

    let resourceUrl = newResource.url.trim();
    if (selectedFile) {
      const blobUrl = URL.createObjectURL(selectedFile);
      objectUrlsRef.current.push(blobUrl);
      resourceUrl = blobUrl;
    } else if (resourceUrl && !isSafeHttpUrl(resourceUrl)) {
      setFormError("Please provide a valid http:// or https:// URL.");
      return;
    }

    try {
      const resource = await mockApi.addResource({
        title: newResource.title.trim(),
        description: newResource.description.trim(),
        category: newResource.category,
        type: newResource.type,
        url: resourceUrl || `/uploads/${selectedFile?.name ?? "resource"}`,
      });
      setResources((prev) => [resource, ...prev]);
      setNewResource({
        title: "",
        description: "",
        category: "stress",
        type: "pdf",
        url: "",
      });
      clearSelectedFile();
      setIsAddModalOpen(false);
      showToast("Resource added successfully.", "success");
    } catch {
      setFormError("Failed to add resource. Please try again.");
    }
  };

  const handleShare = async (resource: Resource) => {
    const shareText = `${resource.title} — ${resource.description}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        showToast("Resource details copied to clipboard.", "success");
      } else {
        showToast("Clipboard is unavailable in this browser.", "info");
      }
    } catch {
      showToast("Could not copy resource details.", "error");
    }
  };

  const getResourceIcon = (type: Resource["type"]) => {
    const icons = {
      pdf: FileText,
      video: Video,
      article: BookOpen,
      worksheet: FileSpreadsheet,
    };
    const Icon = icons[type] || FileText;
    return <Icon className="w-4 h-4" />;
  };

  const getCategoryColor = (category: Resource["category"]) => {
    const colors = {
      stress: "bg-rose-50 text-rose-700 border-rose-200",
      anxiety: "bg-amber-50 text-amber-800 border-amber-200",
      sleep: "bg-indigo-50 text-indigo-700 border-indigo-200",
      depression: "bg-sky-50 text-sky-700 border-sky-200",
      relationships: "bg-orange-50 text-orange-700 border-orange-200",
      academic: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
    return colors[category] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const categories = [
    { value: "all", label: "All Categories" },
    { value: "stress", label: "Stress Management" },
    { value: "anxiety", label: "Anxiety" },
    { value: "sleep", label: "Sleep" },
    { value: "depression", label: "Depression" },
    { value: "relationships", label: "Relationships" },
    { value: "academic", label: "Academic Support" },
  ];

  const types = [
    { value: "all", label: "All Types" },
    { value: "pdf", label: "PDF Documents" },
    { value: "video", label: "Videos" },
    { value: "article", label: "Articles" },
    { value: "worksheet", label: "Worksheets" },
  ];

  const currentAcceptRule = ACCEPTED_TYPES[newResource.type];

  const canPreviewUrl = (url: string) =>
    url.startsWith("blob:") || isSafeHttpUrl(url);

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Resource Management</h1>
          <p className="text-slate-600 text-sm mt-1">
            Manage psychoeducational resources for students
          </p>
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 mt-2 inline-block">
            Demo preview: uploaded files are previewed locally in this session (connect Firebase Storage for persistent cloud hosting).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setUploadError("");
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Resource</span>
        </button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search resources..."
              aria-label="Search resources"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
          >
            {types.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredResources.map((resource) => (
          <Card key={resource.id} className="hover:shadow-md transition-shadow flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-1.5 text-slate-600">
                {getResourceIcon(resource.type)}
                <span className="text-xs font-medium uppercase tracking-wide">
                  {resource.type}
                </span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getCategoryColor(
                  resource.category
                )}`}
              >
                {resource.category}
              </span>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">{resource.title}</h3>
            <p className="text-sm text-slate-600 mb-4 flex-1">{resource.description}</p>

            <div className="text-xs text-slate-500 mb-4">
              Uploaded: {resource.uploadDate}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewResource(resource)}
                className="flex-1 bg-teal-700 hover:bg-teal-800 text-white py-2 px-3 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 text-sm font-medium"
              >
                <Eye className="w-4 h-4" />
                <span>View</span>
              </button>
              <button
                type="button"
                onClick={() => handleShare(resource)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-3 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 text-sm font-medium"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>
            </div>
          </Card>
        ))}
      </div>

      {filteredResources.length === 0 && (
        <Card className="text-center py-12">
          <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">No resources found</h3>
          <p className="text-sm text-slate-500 mb-5">
            {searchTerm || categoryFilter !== "all" || typeFilter !== "all"
              ? "Try adjusting your search criteria or filters."
              : "Get started by adding your first resource."}
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Add Resource
          </button>
        </Card>
      )}

      {/* Add Resource Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Resource"
        size="lg"
      >
        <div className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label htmlFor="res-title" className="block text-sm font-medium text-slate-700 mb-1.5">
              Resource Title *
            </label>
            <input
              id="res-title"
              type="text"
              maxLength={120}
              value={newResource.title}
              onChange={(e) => setNewResource((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              placeholder="Enter resource title"
            />
          </div>

          <div>
            <label htmlFor="res-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
              Description *
            </label>
            <textarea
              id="res-desc"
              value={newResource.description}
              onChange={(e) =>
                setNewResource((prev) => ({ ...prev, description: e.target.value }))
              }
              rows={3}
              maxLength={1000}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              placeholder="Describe the resource and its benefits"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="res-category"
                value={newResource.category}
                onChange={(e) =>
                  setNewResource((prev) => ({
                    ...prev,
                    category: e.target.value as Resource["category"],
                  }))
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              >
                {categories.slice(1).map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="res-type" className="block text-sm font-medium text-slate-700 mb-1.5">
                Type
              </label>
              <select
                id="res-type"
                value={newResource.type}
                onChange={(e) => handleTypeChange(e.target.value as Resource["type"])}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              >
                {types.slice(1).map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1.5">
              File Upload
            </span>
            <input
              ref={fileInputRef}
              id="resource-file-input"
              type="file"
              accept={currentAcceptRule.accept}
              className="sr-only"
              onChange={(e) => handleFileSelection(e.target.files?.[0] ?? null)}
            />
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? "border-teal-600 bg-teal-50"
                  : "border-slate-300 hover:border-teal-500 hover:bg-slate-50"
              }`}
            >
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Click to select a file or drag and drop
              </p>
              <p className="text-xs text-slate-500 mt-1">{currentAcceptRule.hint}</p>
            </div>

            {uploadError && (
              <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-700 mt-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{uploadError}</span>
              </p>
            )}

            {selectedFile && !uploadError && (
              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span className="truncate font-medium">{selectedFile.name}</span>
                  <span className="text-emerald-700 flex-shrink-0">
                    ({formatFileSize(selectedFile.size)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearSelectedFile}
                  aria-label="Remove selected file"
                  className="text-emerald-700 hover:text-emerald-950 p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 text-slate-700 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddResource}
              className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Add Resource
            </button>
          </div>
        </div>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewResource)}
        onClose={() => setPreviewResource(null)}
        title={previewResource?.title || "Resource Preview"}
        size="xl"
      >
        {previewResource && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{previewResource.description}</p>
            {previewResource.url && canPreviewUrl(previewResource.url) ? (
              previewResource.type === "video" ? (
                <video
                  controls
                  src={previewResource.url}
                  className="w-full rounded-xl bg-slate-900 max-h-[60vh]"
                />
              ) : (
                <iframe
                  title={previewResource.title}
                  src={previewResource.url}
                  className="w-full h-[60vh] rounded-xl border border-slate-200"
                />
              )
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                No live file is attached to this sample resource yet. Upload a{" "}
                <span className="font-medium uppercase">{previewResource.type}</span> file to preview it here.
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Resources;
