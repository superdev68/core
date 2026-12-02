package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.TemplateImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TemplateImageRepository extends JpaRepository<TemplateImage, Long> {
    List<TemplateImage> findByTemplateIdAndDeletedDateIsNullOrderBySortOrderAscIdAsc(Long templateId);
    void deleteByTemplateId(Long templateId);
}
