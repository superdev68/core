package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.ContactConsultService;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContactConsultServiceRepository extends JpaRepository<ContactConsultService, Long> {
    List<ContactConsultService> findAllByOrderBySortOrderAscIdAsc();
    List<ContactConsultService> findByIsActiveTrueOrderBySortOrderAscIdAsc();
    boolean existsByCode(String code);
    boolean existsByCodeAndIdNot(String code, Long id);
}
