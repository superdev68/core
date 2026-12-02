package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.ContactConsultServiceRequest;
import com.examplesimpleshop.ecommerce.dto.ContactRequest;
import com.examplesimpleshop.ecommerce.entity.Contact;
import com.examplesimpleshop.ecommerce.entity.ContactConsultService;
import com.examplesimpleshop.ecommerce.event.ContactCreatedEvent;
import com.examplesimpleshop.ecommerce.repository.ContactConsultServiceRepository;
import com.examplesimpleshop.ecommerce.repository.ContactRepository;
import com.examplesimpleshop.ecommerce.util.SlugUtils;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class ContactService {
    private final ContactRepository contactRepository;
    private final ContactConsultServiceRepository consultServiceRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ContactService(
            ContactRepository contactRepository,
            ContactConsultServiceRepository consultServiceRepository,
            ApplicationEventPublisher eventPublisher) {
        this.contactRepository = contactRepository;
        this.consultServiceRepository = consultServiceRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public Contact createContact(ContactRequest request) {
        Contact contact = new Contact(
                request.getName().trim(),
                request.getEmail().trim(),
                request.getPhone().trim(),
                request.getMessage().trim()
        );
        if (request.getCompanyName() != null && !request.getCompanyName().isBlank()) {
            contact.setCompanyName(request.getCompanyName().trim());
        }
        if (request.getServiceIds() != null && !request.getServiceIds().isEmpty()) {
            List<ContactConsultService> services = consultServiceRepository.findAllById(request.getServiceIds());
            contact.setServices(services);
        }

        Contact saved = contactRepository.save(contact);
        // publish contact created event.
        List<String> serviceNames = saved.getServices().stream()
                .map(ContactConsultService::getName)
                .toList();
        eventPublisher.publishEvent(new ContactCreatedEvent(
                saved.getId(), saved.getName(), saved.getEmail(),
                saved.getPhone(), saved.getMessage(), saved.getCreatedAt(), saved.getCompanyName(), serviceNames));
        return saved;
    }

    public List<Contact> getAllContacts() {
        return contactRepository.findAllByDeletedDateIsNullOrderByCreatedAtAsc();
    }

    public Contact getContactById(Long id) {
        return contactRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy liên hệ với id: " + id));
    }

    @Transactional
    public Contact updateStatus(Long id, String status) {
        Contact contact = getContactById(id);
        contact.setStatus(status);
        return contactRepository.save(contact);
    }

    @Transactional
    public void deleteContact(Long id) {
        Contact contact = getContactById(id);
        contact.setDeletedDate(LocalDateTime.now());
        contactRepository.save(contact);
    }

    // ================= CONSULT SERVICES =================

    public List<ContactConsultService> getServices(boolean includeInactive) {
        return includeInactive
                ? consultServiceRepository.findAllByOrderBySortOrderAscIdAsc()
                : consultServiceRepository.findByIsActiveTrueOrderBySortOrderAscIdAsc();
    }

    @Transactional
    public ContactConsultService createConsultService(ContactConsultServiceRequest request) {
        String code = resolveCode(request.getCode(), request.getName());
        if (consultServiceRepository.existsByCode(code)) {
            throw new IllegalArgumentException("Mã dịch vụ đã tồn tại: " + code);
        }
        ContactConsultService entity = new ContactConsultService();
        entity.setCode(code);
        entity.setName(request.getName().trim());
        entity.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        entity.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        return consultServiceRepository.save(entity);
    }

    @Transactional
    public ContactConsultService updateConsultService(Long id, ContactConsultServiceRequest request) {
        ContactConsultService entity = consultServiceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ tư vấn #" + id));
        String code = resolveCode(request.getCode(), request.getName());
        if (consultServiceRepository.existsByCodeAndIdNot(code, id)) {
            throw new IllegalArgumentException("Mã dịch vụ đã tồn tại: " + code);
        }
        entity.setCode(code);
        entity.setName(request.getName().trim());
        if (request.getSortOrder() != null) entity.setSortOrder(request.getSortOrder());
        if (request.getIsActive() != null) entity.setIsActive(request.getIsActive());
        return consultServiceRepository.save(entity);
    }

    @Transactional
    public void deleteConsultService(Long id) {
        ContactConsultService entity = consultServiceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ tư vấn #" + id));
        consultServiceRepository.delete(entity);
    }

    private String resolveCode(String requestedCode, String fallbackName) {
        String raw = (requestedCode != null && !requestedCode.isBlank())
                ? requestedCode.trim()
                : SlugUtils.toSlug(fallbackName);
        String normalized = raw.toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        if (normalized.isBlank()) {
            throw new IllegalArgumentException("Mã dịch vụ (code) không hợp lệ.");
        }
        return normalized.length() > 50 ? normalized.substring(0, 50) : normalized;
    }
}
