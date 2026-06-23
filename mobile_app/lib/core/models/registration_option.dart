class RegistrationDepartmentOption {
  const RegistrationDepartmentOption({
    required this.id,
    required this.name,
    required this.slug,
  });

  final String id;
  final String name;
  final String slug;

  factory RegistrationDepartmentOption.fromJson(Map<String, dynamic> json) {
    return RegistrationDepartmentOption(
      id: json['id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
    );
  }
}

class RegistrationCompanyOption {
  const RegistrationCompanyOption({
    required this.id,
    required this.name,
    required this.slug,
    required this.departments,
  });

  final String id;
  final String name;
  final String slug;
  final List<RegistrationDepartmentOption> departments;

  factory RegistrationCompanyOption.fromJson(Map<String, dynamic> json) {
    return RegistrationCompanyOption(
      id: json['id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
      departments: (json['departments'] as List<dynamic>? ?? [])
          .map((item) => RegistrationDepartmentOption.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }
}
