package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.ContactRequest;
import com.examplesimpleshop.ecommerce.entity.Contact;
import com.examplesimpleshop.ecommerce.event.ContactCreatedEvent;
import com.examplesimpleshop.ecommerce.repository.ContactRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ContactService {
    private final ContactRepository contactRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ContactService(ContactRepository contactRepository, ApplicationEventPublisher eventPublisher) {
        this.contactRepository = contactRepository;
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
        Contact saved = contactRepository.save(contact);
        // publish contact created event.
        eventPublisher.publishEvent(new ContactCreatedEvent(
                saved.getId(), saved.getName(), saved.getEmail(),
                saved.getPhone(), saved.getMessage(), saved.getCreatedAt()));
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
}

