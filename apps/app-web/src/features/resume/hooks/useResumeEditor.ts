import { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getResumeDetail, updateResumeData } from '../api/resumeApi';
import type { ResumeData, BasicInfo } from '../api/types';

type SectionKey =
  | 'basicInfo'
  | 'workExperiences'
  | 'educations'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'customSections';

export function useResumeEditor(resumeId: string) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    data: resume,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['resumes', resumeId],
    queryFn: () => getResumeDetail(resumeId),
    enabled: !!resumeId,
  });

  const data = resume?.resumeData ?? null;

  // debounce 自动保存
  const scheduleSave = useCallback(
    (updatedData: Partial<ResumeData>) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        setSaving(true);
        try {
          await updateResumeData(resumeId, updatedData);
          queryClient.invalidateQueries({ queryKey: ['resumes', resumeId] });
        } finally {
          setSaving(false);
        }
      }, 1000);
    },
    [resumeId, queryClient],
  );

  // 清理 timer
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const updateField = useCallback(
    (section: SectionKey, index: number | null, value: unknown) => {
      if (!data) return;
      let updated: Partial<ResumeData>;

      if (section === 'basicInfo') {
        updated = { basicInfo: value as BasicInfo };
      } else {
        // 如果 value 是数组，直接替换整个数组（用于排序等操作）
        if (Array.isArray(value)) {
          updated = { [section]: value };
        } else {
          const arr = [...((data[section] as unknown[]) ?? [])];
          if (index !== null) {
            arr[index] = value as (typeof arr)[number];
          }
          updated = { [section]: arr };
        }
      }

      // 乐观更新本地缓存
      queryClient.setQueryData(['resumes', resumeId], (old: typeof resume) => {
        if (!old) return old;
        return { ...old, resumeData: { ...old.resumeData, ...updated } };
      });

      scheduleSave(updated);
    },
    [data, resumeId, queryClient, scheduleSave],
  );

  const addField = useCallback(
    (section: SectionKey) => {
      if (!data) return;
      const arr = [...((data[section] as unknown[]) ?? [])];
      const emptyItem = getEmptyItem(section);
      arr.push(emptyItem);
      const updated = { [section]: arr };

      queryClient.setQueryData(['resumes', resumeId], (old: typeof resume) => {
        if (!old) return old;
        return { ...old, resumeData: { ...old.resumeData, ...updated } };
      });

      scheduleSave(updated);
    },
    [data, resumeId, queryClient, scheduleSave],
  );

  const removeField = useCallback(
    (section: SectionKey, index: number) => {
      if (!data) return;
      const arr = [...((data[section] as unknown[]) ?? [])];
      arr.splice(index, 1);
      const updated = { [section]: arr };

      queryClient.setQueryData(['resumes', resumeId], (old: typeof resume) => {
        if (!old) return old;
        return { ...old, resumeData: { ...old.resumeData, ...updated } };
      });

      scheduleSave(updated);
    },
    [data, resumeId, queryClient, scheduleSave],
  );

  return { data, loading: isLoading, saving, error, updateField, addField, removeField };
}

function getEmptyItem(section: string): Record<string, unknown> {
  switch (section) {
    case 'workExperiences':
      return {
        company: '',
        position: '',
        startDate: '',
        endDate: '',
        description: '',
        highlights: [],
      };
    case 'educations':
      return { school: '', major: '', degree: '本科', startDate: '', endDate: '', gpa: '' };
    case 'skills':
      return { level: '熟悉', items: [] };
    case 'projects':
      return {
        name: '',
        role: '',
        startDate: '',
        endDate: '',
        description: '',
        techStack: '',
        highlights: [],
      };
    case 'certifications':
      return { name: '', issuer: '', date: '' };
    case 'customSections':
      return { title: '', items: [] };
    default:
      return {};
  }
}
